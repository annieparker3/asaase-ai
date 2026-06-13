import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'http';
import { readJsonBody, sendJson } from './waitlist';
import { verifyRequestAuth } from './auth';
import {
  checkRateLimit,
  generateChatTitle,
  getClientIp,
  mapGeminiError,
  streamChatResponse,
  type ChatRequest,
  type TitleRequest,
} from './gemini';

function writeNdjson(res: ServerResponse, data: object) {
  res.write(JSON.stringify(data) + '\n');
}

async function requireAuth(
  req: IncomingMessage,
  res: ServerResponse,
  env: Record<string, string>
) {
  const user = await verifyRequestAuth(
    req,
    env.VITE_SUPABASE_URL || env.SUPABASE_URL || '',
    env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || ''
  );

  if (!user) {
    sendJson(res, 401, { error: 'You must be signed in to use the AI chat.' });
    return null;
  }

  return user;
}

async function handleChat(req: IncomingMessage, res: ServerResponse, apiKey: string, env: Record<string, string>) {
  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    sendJson(res, 429, { error: 'Too many requests. Please slow down and try again.' });
    return;
  }

  if (!(await requireAuth(req, res, env))) return;

  try {
    const raw = await readJsonBody(req);
    const body = JSON.parse(raw || '{}') as ChatRequest;

    if (!body.message?.trim()) {
      sendJson(res, 400, { error: 'Message is required.' });
      return;
    }
    if (!body.systemInstruction) {
      sendJson(res, 400, { error: 'System instruction is required.' });
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/x-ndjson');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    for await (const text of streamChatResponse(apiKey, {
      systemInstruction: body.systemInstruction,
      history: body.history || [],
      message: body.message,
    })) {
      writeNdjson(res, { text });
    }

    writeNdjson(res, { done: true });
    res.end();
  } catch (error) {
    if (!res.headersSent) {
      const mapped = mapGeminiError(error);
      sendJson(res, mapped.status, { error: mapped.message });
    } else {
      writeNdjson(res, { error: mapGeminiError(error).message });
      res.end();
    }
  }
}

async function handleTitle(req: IncomingMessage, res: ServerResponse, apiKey: string, env: Record<string, string>) {
  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    sendJson(res, 429, { error: 'Too many requests. Please slow down and try again.' });
    return;
  }

  if (!(await requireAuth(req, res, env))) return;

  try {
    const raw = await readJsonBody(req);
    const body = JSON.parse(raw || '{}') as TitleRequest & { files?: Array<{ name: string }> };

    if (!body.prompt?.trim()) {
      sendJson(res, 400, { error: 'Prompt is required.' });
      return;
    }

    const title = await generateChatTitle(apiKey, {
      prompt: body.prompt,
      fileNames: body.fileNames || body.files?.map(f => f.name),
    });

    sendJson(res, 200, { title });
  } catch (error) {
    const mapped = mapGeminiError(error);
    sendJson(res, mapped.status, { error: mapped.message, title: 'Untitled Chat' });
  }
}

export function geminiApiPlugin(env: Record<string, string> = {}): Plugin {
  const apiKey = env.GEMINI_API_KEY || '';

  return {
    name: 'gemini-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url === '/api/chat' && req.method === 'POST') {
          await handleChat(req, res, apiKey, env);
          return;
        }
        if (req.url === '/api/title' && req.method === 'POST') {
          await handleTitle(req, res, apiKey, env);
          return;
        }
        next();
      });
    },
  };
}

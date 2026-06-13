import { GoogleGenAI, Content } from '@google/genai';

export const GEMINI_MODEL = 'gemini-2.5-flash';

export interface GeminiMessage {
  role: 'user' | 'model';
  content: string;
  files?: Array<{
    name: string;
    type: string;
    content: string;
  }>;
}

export interface ChatRequest {
  systemInstruction: string;
  history: GeminiMessage[];
  message: string;
}

export interface TitleRequest {
  prompt: string;
  fileNames?: string[];
}

const rateLimit = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 40;
const RATE_WINDOW_MS = 60_000;

export function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimit.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimit.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }

  if (entry.count >= RATE_LIMIT) return false;
  entry.count++;
  return true;
}

function getClient(apiKey: string) {
  if (!apiKey) throw new Error('GEMINI_API_KEY is not configured on the server.');
  return new GoogleGenAI({ apiKey });
}

export function formatHistory(messages: GeminiMessage[]): Content[] {
  return messages.map(msg => {
    const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
      { text: msg.content },
    ];

    if (msg.files?.length) {
      msg.files.forEach(file => {
        if (file.type.startsWith('image/')) {
          parts.push({
            inlineData: {
              mimeType: file.type,
              data: file.content.includes(',') ? file.content.split(',')[1] : file.content,
            },
          });
        } else {
          parts.push({ text: `\n[File: ${file.name}]\n${file.content}\n` });
        }
      });
    }

    return { role: msg.role, parts };
  });
}

export async function* streamChatResponse(
  apiKey: string,
  { systemInstruction, history, message }: ChatRequest
): AsyncGenerator<string> {
  const ai = getClient(apiKey);
  const chat = ai.chats.create({
    model: GEMINI_MODEL,
    config: { systemInstruction },
    history: formatHistory(history),
  });

  const stream = await chat.sendMessageStream({ message });

  for await (const chunk of stream) {
    const text = chunk.text ?? '';
    if (text) yield text;
  }
}

export async function generateChatTitle(
  apiKey: string,
  { prompt, fileNames }: TitleRequest
): Promise<string> {
  let titlePrompt = `Generate a concise, 2-4 word title for a chat conversation that starts with this prompt: "${prompt}"`;

  if (fileNames?.length) {
    titlePrompt += ` and includes these files: ${fileNames.join(', ')}`;
  }

  titlePrompt += '. Do not use quotes or special characters in the title.';

  const ai = getClient(apiKey);
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: titlePrompt,
  });

  const title = (response.text ?? '').trim().replace(/["'*.]/g, '');
  return title || 'Untitled Chat';
}

export function mapGeminiError(error: unknown): { status: number; message: string } {
  const msg = error instanceof Error ? error.message : String(error);

  if (msg.includes('429') || msg.toLowerCase().includes('quota')) {
    return { status: 429, message: 'AI is busy — rate limit reached. Please wait a moment and try again.' };
  }
  if (msg.includes('401') || msg.toLowerCase().includes('api key')) {
    return { status: 503, message: 'AI service is not configured correctly. Contact support.' };
  }
  if (msg.includes('404') || msg.toLowerCase().includes('not found')) {
    return { status: 503, message: 'AI model unavailable. Please try again later.' };
  }

  return { status: 500, message: 'The AI brain might be overloaded. Please try again.' };
}

export function getClientIp(req: { headers?: Record<string, string | string[] | undefined>; socket?: { remoteAddress?: string } }): string {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string') return forwarded.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

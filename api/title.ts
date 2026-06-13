import {
  checkRateLimit,
  generateChatTitle,
  getClientIp,
  mapGeminiError,
} from '../server/gemini';
import { verifyRequestAuth } from '../server/auth';

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'AI service is not configured.' });

  const user = await verifyRequestAuth(
    req,
    process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '',
    process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || ''
  );
  if (!user) {
    return res.status(401).json({ error: 'You must be signed in to use the AI chat.' });
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    return res.status(429).json({ error: 'Too many requests. Please slow down and try again.' });
  }

  const body = req.body || {};

  if (!body.prompt?.trim()) return res.status(400).json({ error: 'Prompt is required.' });

  try {
    const title = await generateChatTitle(apiKey, {
      prompt: body.prompt,
      fileNames: body.fileNames || body.files?.map((f: { name: string }) => f.name),
    });
    return res.status(200).json({ title });
  } catch (error) {
    const mapped = mapGeminiError(error);
    return res.status(mapped.status).json({ error: mapped.message, title: 'Untitled Chat' });
  }
}

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const WAITLIST_FILE = path.resolve(__dirname, '../data/waitlist.json');

export interface WaitlistEntry {
  email: string;
  createdAt: string;
}

export interface WaitlistResult {
  ok: boolean;
  error?: string;
  duplicate?: boolean;
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function readWaitlist(): WaitlistEntry[] {
  try {
    if (!fs.existsSync(WAITLIST_FILE)) return [];
    return JSON.parse(fs.readFileSync(WAITLIST_FILE, 'utf-8'));
  } catch {
    return [];
  }
}

export function addToWaitlistFile(email: string): WaitlistResult {
  const normalized = email.trim().toLowerCase();

  if (!normalized) {
    return { ok: false, error: 'Email is required.' };
  }
  if (!validateEmail(normalized)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const entries = readWaitlist();
  if (entries.some(e => e.email === normalized)) {
    return { ok: true, duplicate: true };
  }

  entries.push({ email: normalized, createdAt: new Date().toISOString() });

  fs.mkdirSync(path.dirname(WAITLIST_FILE), { recursive: true });
  fs.writeFileSync(WAITLIST_FILE, JSON.stringify(entries, null, 2));

  return { ok: true };
}

export async function addToWaitlistSupabase(
  email: string,
  supabaseUrl: string,
  serviceKey: string
): Promise<WaitlistResult> {
  const normalized = email.trim().toLowerCase();

  if (!validateEmail(normalized)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const res = await fetch(`${supabaseUrl}/rest/v1/waitlist`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ email: normalized }),
  });

  if (res.status === 409) {
    return { ok: true, duplicate: true };
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    return { ok: false, error: detail || 'Could not save your email. Try again later.' };
  }

  return { ok: true };
}

export async function addToWaitlist(
  email: string,
  options?: { supabaseUrl?: string; supabaseKey?: string }
): Promise<WaitlistResult> {
  if (options?.supabaseUrl && options?.supabaseKey) {
    return addToWaitlistSupabase(email, options.supabaseUrl, options.supabaseKey);
  }
  return addToWaitlistFile(email);
}

export function readJsonBody(req: import('http').IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

export function sendJson(
  res: import('http').ServerResponse,
  status: number,
  data: object
): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

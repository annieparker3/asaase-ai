const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(email) {
  return EMAIL_RE.test(email);
}

async function addToSupabase(email, url, key) {
  const res = await fetch(`${url}/rest/v1/waitlist`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: key,
      Authorization: `Bearer ${key}`,
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ email }),
  });

  if (res.status === 409) return { ok: true, duplicate: true };
  if (!res.ok) return { ok: false, error: 'Could not save your email. Try again later.' };
  return { ok: true };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });

  const email = (req.body?.email || '').trim().toLowerCase();

  if (!email) return res.status(400).json({ error: 'Email is required.' });
  if (!validateEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(503).json({
      error: 'Waitlist storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
    });
  }

  const result = await addToSupabase(email, supabaseUrl, supabaseKey);

  if (!result.ok) return res.status(400).json({ error: result.error });

  return res.status(200).json({
    message: result.duplicate
      ? "You're already on the waitlist!"
      : "You're on the list! We'll notify you at launch.",
    duplicate: !!result.duplicate,
  });
}

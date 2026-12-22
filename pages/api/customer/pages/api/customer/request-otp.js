import crypto from 'crypto';

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const email = (req.body?.email || '').trim().toLowerCase();
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  // Generate a 6-digit code and hash it so the raw code is never stored.
  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = crypto.createHash('sha256').update(code).digest('hex');
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

  // TODO: Save { email, codeHash, expiresAt } in your DB/KV store,
  // then send `code` via your email provider (e.g., Resend).

  return res.status(200).json({ ok: true, message: 'Code sent if email is eligible.' });
}

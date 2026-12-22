import crypto from 'crypto';
import { hashOtp } from '../../../lib/customerAuth';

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

  const otpSecret = process.env.OTP_HASH_SECRET || process.env.CUSTOMER_SESSION_SECRET || '';
  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hashOtp(code, otpSecret);
  const expiresAt = Date.now() + 10 * 60 * 1000;

  // TODO: Persist { email, codeHash, expiresAt } in your DB/KV store and send `code` via email.
  void codeHash;
  void expiresAt;

  return res.status(200).json({ ok: true, message: 'If the email is eligible, a code has been sent.' });
}

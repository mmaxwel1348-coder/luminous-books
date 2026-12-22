import crypto from 'crypto';
import { getSessionCookieName, signSessionValue } from '../../../lib/customerAuth';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const email = (req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim();
  if (!email || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'Email and 6-digit code are required.' });
  }

  const secret = process.env.CUSTOMER_SESSION_SECRET;
  if (!secret) {
    return res.status(500).json({ error: 'Server session secret is not configured.' });
  }

  // TODO: Look up the stored OTP record for `email`, verify it isn't expired,
  // compare sha256(code) with timingSafeEqual, and delete/mark it used.
  const incomingHash = crypto.createHash('sha256').update(code).digest('hex');
  void incomingHash;

  const token = signSessionValue(
    { email, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 },
    secret
  );

  const isProd = process.env.NODE_ENV === 'production';
  const cookieParts = [
    `${getSessionCookieName()}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=604800',
  ];
  if (isProd) cookieParts.push('Secure');

  res.setHeader('Set-Cookie', cookieParts.join('; '));
  return res.status(200).json({ authenticated: true });
}

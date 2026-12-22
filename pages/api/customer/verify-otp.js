import {
  getSessionCookieName,
  hashOtp,
  signSessionValue,
  timingSafeEqualHex,
} from '../../../lib/customerAuth';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const email = (req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim();
  if (!email || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'Email and 6-digit code are required.' });
  }

  const sessionSecret = process.env.CUSTOMER_SESSION_SECRET;
  if (!sessionSecret) {
    return res.status(500).json({ error: 'Server session secret is not configured.' });
  }

  const otpSecret = process.env.OTP_HASH_SECRET || sessionSecret;
  const incomingHash = hashOtp(code, otpSecret);

  // TODO: Load { codeHash, expiresAt, used } for `email` from your DB/KV store.
  // Replace the placeholder check below with real DB verification + single-use invalidation:
  // if (!record || record.used || Date.now() > record.expiresAt || !timingSafeEqualHex(incomingHash, record.codeHash)) {
  //   return res.status(401).json({ error: 'Invalid or expired code.' });
  // }
  void timingSafeEqualHex;
  void incomingHash;

  const token = signSessionValue(
    { email, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 },
    sessionSecret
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

import crypto from 'crypto';
import { hashOtp, getSessionCookieName } from '../../../lib/customerAuth';

async function redisCommand(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });
  if (!res.ok) {
    throw new Error(`Upstash Redis error: ${await res.text()}`);
  }
  return res.json();
}

function buildSessionCookie(email, secret) {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ email, exp })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');
  const name = getSessionCookieName ? getSessionCookieName() : 'luminous_session';
  return `${name}=${payload}.${sig}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}`;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const email = (req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim();

  if (!email || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'Invalid email or 6-digit code.' });
  }

  const sessionSecret = process.env.CUSTOMER_SESSION_SECRET;
  const otpSecret = process.env.OTP_HASH_SECRET || sessionSecret || '';

  if (!sessionSecret) {
    return res.status(500).json({ error: 'Session secret is not configured.' });
  }
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return res.status(500).json({ error: 'Storage service is not configured.' });
  }

  try {
    const key = `otp:${email}`;
    const stored = await redisCommand(['GET', key]);
    const storedHash = stored?.result;

    if (!storedHash || typeof storedHash !== 'string') {
      return res.status(401).json({ error: 'Code is invalid or expired.' });
    }

    const inputHash = hashOtp(code, otpSecret);
    const a = Buffer.from(storedHash, 'utf8');
    const b = Buffer.from(inputHash, 'utf8');
    const match = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!match) {
      return res.status(401).json({ error: 'Invalid code.' });
    }

    // Single-use: delete the code right after it succeeds
    await redisCommand(['DEL', key]);

    const cookie = buildSessionCookie(email, sessionSecret);
    res.setHeader('Set-Cookie', cookie);

    return res.status(200).json({ ok: true, email });
  } catch (err) {
    console.error('OTP verification error:', err);
    return res.status(500).json({ error: 'Verification failed.' });
  }
}

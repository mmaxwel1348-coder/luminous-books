import crypto from 'crypto';
import { hashOtp } from '../../../lib/customerAuth';

function isValidEmail(email) {
  return (
    typeof email === 'string' &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  );
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const email = (req.body?.email || '').trim().toLowerCase();
  if (!isValidEmail(email)) {
    return res
      .status(400)
      .json({ error: 'Please enter a valid email address.' });
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return res.status(500).json({ error: 'Email service is not configured.' });
  }

  const otpSecret =
    process.env.OTP_HASH_SECRET || process.env.CUSTOMER_SESSION_SECRET || '';
  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hashOtp(code, otpSecret);
  const expiresAt = Date.now() + 10 * 60 * 1000;

  // TODO: Save { email, codeHash, expiresAt } in Upstash Redis/DB for verify-otp.js
  void codeHash;
  void expiresAt;

  const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';

  const emailRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: email,
      subject: 'Your Luminous Books login code',
      html: `<p>Your 6-digit login code is:</p><h2>${code}</h2><p>This code expires in 10 minutes.</p>`,
    }),
  });

  if (!emailRes.ok) {
    const errText = await emailRes.text();
    console.error('Resend error:', errText);
    return res.status(502).json({ error: 'Failed to send verification email.' });
  }

  return res.status(200).json({
    ok: true,
    message: 'If the email is eligible, a code has been sent.',
  });
}

import {
  getSessionCookieName,
  parseCookies,
  verifySessionValue,
} from '../../../lib/customerAuth';

export default function handler(req, res) {
  const cookieName = getSessionCookieName();

  if (req.method === 'DELETE') {
    const isProd = process.env.NODE_ENV === 'production';
    const parts = [
      `${cookieName}=`,
      'Path=/',
      'HttpOnly',
      'Max-Age=0',
      'SameSite=Lax',
    ];
    if (isProd) parts.push('Secure');
    res.setHeader('Set-Cookie', parts.join('; '));
    return res.status(200).json({ authenticated: false });
  }

  const cookies = parseCookies(req.headers.cookie || '');
  const session = verifySessionValue(
    cookies[cookieName],
    process.env.CUSTOMER_SESSION_SECRET
  );

  if (!session || (session.exp && Date.now() > session.exp)) {
    return res.status(200).json({ authenticated: false });
  }

  return res.status(200).json({ authenticated: true, email: session.email });
}

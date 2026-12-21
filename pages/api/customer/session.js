import { parseCookies } from '../../../lib/customerAuth';

export default function handler(req, res) {
  if (req.method === 'DELETE') {
    res.setHeader(
      'Set-Cookie',
      'customer_session=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax'
    );
    return res.status(200).json({ authenticated: false });
  }

  const cookies = parseCookies(req.headers.cookie || '');
  const hasSession = Boolean(cookies.customer_session);

  return res.status(200).json({ authenticated: hasSession });
}

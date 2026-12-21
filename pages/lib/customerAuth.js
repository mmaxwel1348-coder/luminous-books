import crypto from 'crypto';

export function parseCookies(cookieHeader = '') {
  return cookieHeader.split(';').reduce((acc, part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      acc[key] = decodeURIComponent(val);
    }
    return acc;
  }, {});
}

export function normalizeEmail(email = '') {
  return String(email).trim().toLowerCase();
}

function getSecret() {
  return (
    process.env.CUSTOMER_SESSION_SECRET ||
    'local-dev-only-secret-change-in-vercel-32chars'
  );
}

export function hashOtp(email, code) {
  return crypto
    .createHmac('sha256', getSecret())
    .update(`${normalizeEmail(email)}:${String(code).trim()}`)
    .digest('hex');
}

export function createOtpCookieToken(email, name, code) {
  const cleanEmail = normalizeEmail(email);
  const payload = Buffer.from(
    JSON.stringify({
      email: cleanEmail,
      name: (name || 'Reader').trim().slice(0, 80),
      codeHash: hashOtp(cleanEmail, code),
      exp: Date.now() + 10 * 60 * 1000
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyOtpFromCookie(req, email, code) {
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies.lb_otp_challenge;
  if (!token || !token.includes('.')) return null;

  const [payload, sig] = token.split('.');
  const expectedSig = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || data.exp < Date.now()) return null;
    if (normalizeEmail(email) !== data.email) return null;

    const submittedHash = Buffer.from(hashOtp(data.email, code));
    const expectedHash = Buffer.from(data.codeHash);
    if (
      submittedHash.length !== expectedHash.length ||
      !crypto.timingSafeEqual(submittedHash, expectedHash)
    ) {
      return null;
    }

    return { email: data.email, name: data.name || 'Reader' };
  } catch {
    return null;
  }
}

export function createCustomerSessionToken(customer) {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'customer',
      email: customer.email,
      name: customer.name,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function getCustomerSession(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies.lb_customer_session;
  if (!token || !token.includes('.')) return null;

  const [payload, sig] = token.split('.');
  const expectedSig = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (data.role !== 'customer' || !data.email || data.exp <= Date.now()) return null;
    return { email: data.email, name: data.name || 'Reader' };
  } catch {
    return null;
  }
}

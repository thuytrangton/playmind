import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { DecodedIdToken } from 'firebase-admin/auth';

export interface AuthRequest extends Request {
  user?: {
    uid: string;
    email: string;
    name?: string;
    isDemo?: boolean;
  };
}

// Deterministic 32-byte signing key so custom registered account tokens remain valid across server restarts and reloads
const SESSION_SIGNING_SECRET = crypto
  .createHash('sha256')
  .update(
    process.env.SESSION_SECRET ||
      process.env.CLOUD_SQL_CONNECTION_NAME ||
      process.env.PGPASSWORD ||
      'playmind-math-persistent-session-secret-v1'
  )
  .digest('hex');

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  const storedBuffer = Buffer.from(keyHex, 'hex');
  if (derivedBuffer.length !== storedBuffer.length) return false;
  return crypto.timingSafeEqual(derivedBuffer, storedBuffer);
}

export function issueCustomSessionToken(payload: {
  uid: string;
  email: string;
  name: string;
}): string {
  const data = {
    uid: payload.uid,
    email: payload.email,
    name: payload.name,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 30, // 30 days persistent login
  };
  const encodedPayload = Buffer.from(JSON.stringify(data), 'utf8').toString(
    'base64url'
  );
  const signature = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `pmcustom.${encodedPayload}.${signature}`;
}

export function verifyCustomSessionToken(token: string): {
  uid: string;
  email: string;
  name: string;
} | null {
  if (!token.startsWith('pmcustom.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encodedPayload, signature] = parts;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    );
    if (!parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return {
      uid: String(parsed.uid),
      email: String(parsed.email),
      name: String(parsed.name || 'Học sinh PlayMind'),
    };
  } catch {
    return null;
  }
}

const DEMO_ACCOUNTS: Record<string, { uid: string; email: string; name: string }> = {
  'demo-student-token': {
    uid: 'demo-student-uid',
    email: 'hocsinh.demo@playmind.edu.vn',
    name: 'Minh Khôi (Học sinh Demo)',
  },
  'demo-teacher-token': {
    uid: 'demo-teacher-uid',
    email: 'giaovien.demo@playmind.edu.vn',
    name: 'Cô Thuỳ Trang (Giáo viên Demo)',
  },
  'demo-admin-token': {
    uid: 'demo-admin-uid',
    email: 'admin.demo@playmind.edu.vn',
    name: 'Quản trị hệ thống PlayMind',
  },
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
  }

  const token = authHeader.split('Bearer ')[1].trim();

  // 1. Check built-in demo accounts
  if (DEMO_ACCOUNTS[token]) {
    req.user = {
      ...DEMO_ACCOUNTS[token],
      isDemo: true,
    };
    return next();
  }

  // 2. Check custom registered session token (pmcustom.<payload>.<sig>)
  const customVerified = verifyCustomSessionToken(token);
  if (customVerified) {
    req.user = {
      ...customVerified,
      isDemo: false,
    };
    return next();
  }

  // 3. Verify Firebase Google Auth ID Token
  try {
    const decodedToken: DecodedIdToken = await adminAuth.verifyIdToken(token);
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email || `${decodedToken.uid}@playmind.edu.vn`,
      name:
        decodedToken.name ||
        decodedToken.email?.split('@')[0] ||
        'Học sinh PlayMind',
      isDemo: false,
    };
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res
      .status(401)
      .json({ error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' });
  }
};

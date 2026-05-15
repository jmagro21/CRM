import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

let _jwtSecret: string | null = null;

function resolveJwtSecret(): string {
  if (_jwtSecret) return _jwtSecret;
  const secret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('[CRM] NEXTAUTH_SECRET must be set in production');
    }
    // Dev only: random per-startup secret (sessions invalidate on restart)
    console.warn('[CRM] WARNING: No JWT secret configured. Using ephemeral random secret (dev only).');
    _jwtSecret = crypto.randomBytes(32).toString('hex');
    return _jwtSecret;
  }
  _jwtSecret = secret;
  return _jwtSecret;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(payload: { userId: string; email: string; role: string }): string {
  return jwt.sign(payload, resolveJwtSecret(), { expiresIn: '7d' });
}

export function verifyToken(token: string): { userId: string; email: string; role: string } | null {
  try {
    return jwt.verify(token, resolveJwtSecret()) as { userId: string; email: string; role: string };
  } catch {
    return null;
  }
}

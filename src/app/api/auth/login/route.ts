import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword, generateToken } from '@/lib/auth';
import { isLdapEnabled, authenticateLdap, getLdapDefaultRole } from '@/lib/ldap';
import { checkRateLimit, resetRateLimit } from '@/lib/rate-limit';

const ALLOWED_ROLES = ['user', 'manager', 'admin'] as const;

export async function POST(request: NextRequest) {
  try {
    // Rate limiting per IP — 10 attempts / 15 min
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';

    if (!checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000)) {
      return NextResponse.json(
        { error: 'Trop de tentatives. Réessayez dans 15 minutes.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { email, password } = body;

    // Input validation
    if (
      !email || !password ||
      typeof email !== 'string' || typeof password !== 'string' ||
      email.length > 254 || password.length > 256
    ) {
      return NextResponse.json({ error: 'Identifiants incorrects' }, { status: 401 });
    }

    const setAuthCookie = (res: NextResponse, token: string) => {
      res.cookies.set('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: '/',
      });
    };

    let userId: string;
    let userEmail: string;
    let userRole: string;

    // ── Try LDAP / Active Directory first ──────────────────────────────────
    if (isLdapEnabled()) {
      const username = email.includes('@') ? email.split('@')[0] : email;
      const ldapUser = await authenticateLdap(username, password);

      if (ldapUser) {
        const existing = await prisma.user.findUnique({ where: { email: ldapUser.email } });

        if (existing) {
          await prisma.user.update({
            where: { id: existing.id },
            data: { name: ldapUser.name, authProvider: 'ldap' },
          });
          userId = existing.id;
          userEmail = existing.email;
          userRole = existing.role;
        } else {
          const defaultRole = getLdapDefaultRole();
          const safeRole = ALLOWED_ROLES.includes(defaultRole as typeof ALLOWED_ROLES[number])
            ? (defaultRole as typeof ALLOWED_ROLES[number])
            : 'user';

          const created = await prisma.user.create({
            data: {
              email: ldapUser.email,
              name: ldapUser.name,
              password: null,
              role: safeRole,
              authProvider: 'ldap',
            },
          });
          userId = created.id;
          userEmail = created.email;
          userRole = created.role;
        }

        resetRateLimit(`login:${ip}`);
        const token = generateToken({ userId, email: userEmail, role: userRole });
        const response = NextResponse.json({ success: true });
        setAuthCookie(response, token);
        return response;
      }
    }

    // ── Local authentication ───────────────────────────────────────────────
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.password) {
      return NextResponse.json({ error: 'Identifiants incorrects' }, { status: 401 });
    }

    const isValid = await verifyPassword(password, user.password);
    if (!isValid) {
      return NextResponse.json({ error: 'Identifiants incorrects' }, { status: 401 });
    }

    resetRateLimit(`login:${ip}`);
    const token = generateToken({ userId: user.id, email: user.email, role: user.role });
    const response = NextResponse.json({ success: true });
    setAuthCookie(response, token);
    return response;
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}


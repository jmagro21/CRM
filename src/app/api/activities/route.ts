import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const contactId = searchParams.get('contactId');
    const companyId = searchParams.get('companyId');
    const dealId = searchParams.get('dealId');

    const activities = await prisma.activity.findMany({
      where: {
        ...(contactId ? { contactId } : {}),
        ...(companyId ? { companyId } : {}),
        ...(dealId ? { dealId } : {}),
      },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(activities);
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    const decoded = token ? verifyToken(token) : null;

    if (!decoded) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const { type, title, description, contactId, companyId, dealId } = await request.json();

    if (!title) {
      return NextResponse.json({ error: 'Titre requis' }, { status: 400 });
    }

    const activity = await prisma.activity.create({
      data: {
        type: type || 'note',
        title,
        description: description || null,
        contactId: contactId || null,
        companyId: companyId || null,
        dealId: dealId || null,
        userId: decoded.userId,
      },
      include: { user: { select: { id: true, name: true } } },
    });

    return NextResponse.json(activity, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

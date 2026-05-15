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
    const userId = searchParams.get('userId');

    const reports = await prisma.visitReport.findMany({
      where: {
        ...(contactId ? { contactId } : {}),
        ...(companyId ? { companyId } : {}),
        ...(dealId ? { dealId } : {}),
        ...(userId ? { userId } : {}),
      },
      include: {
        user: { select: { id: true, name: true } },
        contact: { select: { id: true, firstName: true, lastName: true } },
        company: { select: { id: true, name: true } },
        deal: { select: { id: true, title: true } },
      },
      orderBy: { date: 'desc' },
    });

    return NextResponse.json(reports);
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

    const { date, type, objectives, summary, clientNeeds, nextSteps, sentiment, contactId, companyId, dealId } = await request.json();

    if (!summary || !date) {
      return NextResponse.json({ error: 'Date et résumé requis' }, { status: 400 });
    }

    const report = await prisma.visitReport.create({
      data: {
        date: new Date(date),
        type: type || 'visit',
        objectives: objectives || null,
        summary,
        clientNeeds: clientNeeds || null,
        nextSteps: nextSteps || null,
        sentiment: sentiment || null,
        contactId: contactId || null,
        companyId: companyId || null,
        dealId: dealId || null,
        userId: decoded.userId,
      },
      include: {
        user: { select: { id: true, name: true } },
        contact: { select: { id: true, firstName: true, lastName: true } },
        company: { select: { id: true, name: true } },
        deal: { select: { id: true, title: true } },
      },
    });

    return NextResponse.json(report, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

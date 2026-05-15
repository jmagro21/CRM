import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }
    const { id } = await params;
    const report = await prisma.visitReport.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true } },
        contact: { select: { id: true, firstName: true, lastName: true } },
        company: { select: { id: true, name: true } },
        deal: { select: { id: true, title: true } },
      },
    });
    if (!report) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    return NextResponse.json(report);
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    const decoded = token ? verifyToken(token) : null;
    if (!decoded) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.visitReport.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    if (existing.userId !== decoded.userId && decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
    }

    const { date, type, objectives, summary, clientNeeds, nextSteps, sentiment, contactId, companyId, dealId } = await request.json();

    const report = await prisma.visitReport.update({
      where: { id },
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
      },
      include: {
        user: { select: { id: true, name: true } },
        contact: { select: { id: true, firstName: true, lastName: true } },
        company: { select: { id: true, name: true } },
        deal: { select: { id: true, title: true } },
      },
    });

    return NextResponse.json(report);
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    const decoded = token ? verifyToken(token) : null;
    if (!decoded) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.visitReport.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
    if (existing.userId !== decoded.userId && decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
    }

    await prisma.visitReport.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

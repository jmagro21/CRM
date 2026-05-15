import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const deals = await prisma.deal.findMany({
      include: { company: true, contact: true, owner: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(deals);
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const data = await request.json();
    const deal = await prisma.deal.create({
      data: {
        title: data.title,
        value: parseFloat(data.value),
        stage: data.stage,
        probability: parseInt(data.probability),
        closeDate: data.closeDate ? new Date(data.closeDate) : null,
        companyId: data.companyId || null,
        contactId: data.contactId || null,
        ownerId: data.ownerId || null,
        notes: data.notes,
      },
    });
    return NextResponse.json(deal);
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

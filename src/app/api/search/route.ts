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

    const q = new URL(request.url).searchParams.get('q')?.trim();
    if (!q || q.length < 2) return NextResponse.json({ contacts: [], companies: [], deals: [], tasks: [] });

    const [contacts, companies, deals, tasks] = await Promise.all([
      prisma.contact.findMany({
        where: {
          OR: [
            { firstName: { contains: q, mode: 'insensitive' } },
            { lastName: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, firstName: true, lastName: true, email: true, jobTitle: true },
        take: 5,
      }),
      prisma.company.findMany({
        where: { name: { contains: q, mode: 'insensitive' } },
        select: { id: true, name: true, industry: true },
        take: 5,
      }),
      prisma.deal.findMany({
        where: { title: { contains: q, mode: 'insensitive' } },
        select: { id: true, title: true, stage: true, value: true },
        take: 5,
      }),
      prisma.task.findMany({
        where: { title: { contains: q, mode: 'insensitive' } },
        select: { id: true, title: true, status: true, priority: true },
        take: 5,
      }),
    ]);

    return NextResponse.json({ contacts, companies, deals, tasks });
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

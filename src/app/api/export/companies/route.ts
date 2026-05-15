import { NextResponse } from 'next/server';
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

    const companies = await prisma.company.findMany({
      include: { tags: true, _count: { select: { contacts: true, deals: true } } },
      orderBy: { name: 'asc' },
    });

    const header = ['Nom', 'Secteur', 'Taille', 'Email', 'Téléphone', 'Site web', 'Adresse', 'Contacts', 'Deals', 'Tags', 'Créé le'];
    const rows = companies.map(c => [
      c.name,
      c.industry || '',
      c.size || '',
      c.email || '',
      c.phone || '',
      c.website || '',
      c.address || '',
      String(c._count.contacts),
      String(c._count.deals),
      c.tags.map(t => t.name).join(';'),
      c.createdAt.toLocaleDateString('fr-FR'),
    ]);

    const csv = [header, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="entreprises.csv"',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

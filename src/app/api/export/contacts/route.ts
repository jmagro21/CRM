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

    const contacts = await prisma.contact.findMany({
      include: { company: true, tags: true },
      orderBy: { lastName: 'asc' },
    });

    const header = ['Prénom', 'Nom', 'Email', 'Téléphone', 'Poste', 'Entreprise', 'Source', 'Tags', 'Créé le'];
    const rows = contacts.map(c => [
      c.firstName,
      c.lastName,
      c.email || '',
      c.phone || '',
      c.jobTitle || '',
      c.company?.name || '',
      c.source || '',
      c.tags.map(t => t.name).join(';'),
      c.createdAt.toLocaleDateString('fr-FR'),
    ]);

    const csv = [header, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="contacts.csv"',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

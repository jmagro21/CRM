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

    const [deals, tasks, contacts, companies] = await Promise.all([
      prisma.deal.findMany({ select: { stage: true, value: true } }),
      prisma.task.findMany({ select: { status: true } }),
      prisma.contact.findMany({ select: { createdAt: true } }),
      prisma.company.findMany({
        select: { name: true, _count: { select: { deals: true } }, deals: { select: { value: true } } },
      }),
    ]);

    // Deals by stage
    const stageMap: Record<string, { count: number; value: number }> = {};
    for (const deal of deals) {
      if (!stageMap[deal.stage]) stageMap[deal.stage] = { count: 0, value: 0 };
      stageMap[deal.stage].count++;
      stageMap[deal.stage].value += deal.value;
    }
    const dealsByStage = Object.entries(stageMap).map(([stage, data]) => ({ stage, ...data }));

    // Tasks by status
    const statusMap: Record<string, number> = {};
    for (const task of tasks) {
      statusMap[task.status] = (statusMap[task.status] || 0) + 1;
    }
    const tasksByStatus = Object.entries(statusMap).map(([status, count]) => ({ status, count }));

    // Contacts by month (last 12 months)
    const now = new Date();
    const contactsByMonth: { month: string; count: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const count = contacts.filter(c => c.createdAt >= d && c.createdAt < next).length;
      contactsByMonth.push({
        month: d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
        count,
      });
    }

    // Top companies by deal value
    const topCompanies = companies
      .map(c => ({
        name: c.name,
        deals: c._count.deals,
        value: c.deals.reduce((sum, d) => sum + d.value, 0),
      }))
      .filter(c => c.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);

    return NextResponse.json({ dealsByStage, tasksByStatus, contactsByMonth, topCompanies });
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import KanbanBoard from '@/components/KanbanBoard';

export default async function DealsPage() {
  const deals = await prisma.deal.findMany({
    include: { company: true, contact: true, owner: true },
    orderBy: { createdAt: 'desc' },
  });

  const stages = [
    { id: 'lead', name: 'Prospect', color: 'bg-blue-500' },
    { id: 'qualified', name: 'Qualifié', color: 'bg-green-500' },
    { id: 'proposal', name: 'Proposition', color: 'bg-yellow-500' },
    { id: 'negotiation', name: 'Négociation', color: 'bg-orange-500' },
    { id: 'won', name: 'Gagné', color: 'bg-emerald-500' },
    { id: 'lost', name: 'Perdu', color: 'bg-red-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Deals - Pipeline</h1>
        <Link href="/deals/new" className="btn btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Nouveau deal
        </Link>
      </div>

      <KanbanBoard deals={deals} stages={stages} />
    </div>
  );
}

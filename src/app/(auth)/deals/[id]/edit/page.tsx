import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import DealForm from '@/components/DealForm';
import { notFound } from 'next/navigation';

export default async function EditDealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [deal, companies, contacts, users] = await Promise.all([
    prisma.deal.findUnique({ where: { id } }),
    prisma.company.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.contact.findMany({ select: { id: true, firstName: true, lastName: true }, orderBy: { lastName: 'asc' } }),
    prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
  ]);

  if (!deal) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/deals" className="p-2 hover:bg-gray-100 rounded">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Modifier le deal</h1>
      </div>

      <div className="card max-w-2xl">
        <DealForm
          companies={companies}
          contacts={contacts}
          users={users}
          dealId={id}
          initialData={{
            title: deal.title,
            value: deal.value,
            stage: deal.stage,
            probability: deal.probability,
            closeDate: deal.closeDate,
            companyId: deal.companyId,
            contactId: deal.contactId,
            ownerId: deal.ownerId,
            notes: deal.notes,
          }}
        />
      </div>
    </div>
  );
}

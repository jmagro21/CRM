import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import DealForm from '@/components/DealForm';

export default async function NewDealPage() {
  const [companies, contacts, users] = await Promise.all([
    prisma.company.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.contact.findMany({ select: { id: true, firstName: true, lastName: true }, orderBy: { lastName: 'asc' } }),
    prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/deals" className="p-2 hover:bg-gray-100 rounded">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Nouveau deal</h1>
      </div>

      <div className="card max-w-2xl">
        <DealForm companies={companies} contacts={contacts} users={users} />
      </div>
    </div>
  );
}

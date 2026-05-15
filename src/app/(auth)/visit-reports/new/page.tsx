import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import VisitReportForm from '@/components/VisitReportForm';

export default async function NewVisitReportPage({ searchParams }: { searchParams: Promise<{ contactId?: string; companyId?: string; dealId?: string }> }) {
  const { contactId, companyId, dealId } = await searchParams;

  const [contacts, companies, deals] = await Promise.all([
    prisma.contact.findMany({ select: { id: true, firstName: true, lastName: true }, orderBy: { lastName: 'asc' } }),
    prisma.company.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.deal.findMany({ select: { id: true, title: true }, orderBy: { title: 'asc' } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/visit-reports" className="p-2 hover:bg-gray-100 rounded">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nouveau compte-rendu</h1>
          <p className="text-gray-500 text-sm">Documentez votre visite ou échange client</p>
        </div>
      </div>

      <div className="card max-w-3xl">
        <VisitReportForm
          contacts={contacts}
          companies={companies}
          deals={deals}
          initialData={contactId || companyId || dealId ? {
            date: new Date().toISOString(),
            type: 'visit',
            objectives: null,
            summary: '',
            clientNeeds: null,
            nextSteps: null,
            sentiment: null,
            contactId: contactId || null,
            companyId: companyId || null,
            dealId: dealId || null,
          } : undefined}
        />
      </div>
    </div>
  );
}

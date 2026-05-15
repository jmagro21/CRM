import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import VisitReportForm from '@/components/VisitReportForm';

export default async function EditVisitReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [report, contacts, companies, deals] = await Promise.all([
    prisma.visitReport.findUnique({ where: { id } }),
    prisma.contact.findMany({ select: { id: true, firstName: true, lastName: true }, orderBy: { lastName: 'asc' } }),
    prisma.company.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.deal.findMany({ select: { id: true, title: true }, orderBy: { title: 'asc' } }),
  ]);

  if (!report) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/visit-reports" className="p-2 hover:bg-gray-100 rounded">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Modifier le compte-rendu</h1>
      </div>

      <div className="card max-w-3xl">
        <VisitReportForm
          reportId={id}
          contacts={contacts}
          companies={companies}
          deals={deals}
          initialData={{
            date: report.date.toISOString(),
            type: report.type,
            objectives: report.objectives,
            summary: report.summary,
            clientNeeds: report.clientNeeds,
            nextSteps: report.nextSteps,
            sentiment: report.sentiment,
            contactId: report.contactId,
            companyId: report.companyId,
            dealId: report.dealId,
          }}
        />
      </div>
    </div>
  );
}

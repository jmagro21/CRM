import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Plus, FileText, SmilePlus, Meh, Frown, Building2, User, Briefcase } from 'lucide-react';
import DeleteButton from '@/components/DeleteButton';

const TYPE_LABELS: Record<string, string> = {
  visit: 'Visite client',
  call: 'Appel téléphonique',
  demo: 'Démonstration',
  event: 'Salon / Événement',
  video: 'Visioconférence',
  other: 'Autre',
};

const TYPE_COLORS: Record<string, string> = {
  visit: 'bg-blue-100 text-blue-700',
  call: 'bg-purple-100 text-purple-700',
  demo: 'bg-yellow-100 text-yellow-700',
  event: 'bg-green-100 text-green-700',
  video: 'bg-cyan-100 text-cyan-700',
  other: 'bg-gray-100 text-gray-700',
};

function SentimentIcon({ sentiment }: { sentiment: string | null }) {
  if (sentiment === 'positive') return <SmilePlus className="w-4 h-4 text-green-500" />;
  if (sentiment === 'neutral') return <Meh className="w-4 h-4 text-yellow-500" />;
  if (sentiment === 'negative') return <Frown className="w-4 h-4 text-red-500" />;
  return null;
}

export default async function VisitReportsPage() {
  const reports = await prisma.visitReport.findMany({
    include: {
      user: { select: { id: true, name: true } },
      contact: { select: { id: true, firstName: true, lastName: true } },
      company: { select: { id: true, name: true } },
      deal: { select: { id: true, title: true } },
    },
    orderBy: { date: 'desc' },
  });

  // Group by month
  const grouped: Record<string, typeof reports> = {};
  for (const report of reports) {
    const key = new Date(report.date).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(report);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Comptes-rendus de visite</h1>
          <p className="text-gray-500 text-sm">{reports.length} compte{reports.length !== 1 ? 's' : ''}-rendu{reports.length !== 1 ? 's' : ''}</p>
        </div>
        <Link href="/visit-reports/new" className="btn btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Nouveau compte-rendu
        </Link>
      </div>

      {reports.length === 0 ? (
        <div className="card text-center py-16">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">Aucun compte-rendu pour l&apos;instant</p>
          <p className="text-gray-400 text-sm mt-1">Créez votre premier compte-rendu de visite client</p>
          <Link href="/visit-reports/new" className="btn btn-primary mt-4 inline-flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Créer un compte-rendu
          </Link>
        </div>
      ) : (
        Object.entries(grouped).map(([month, monthReports]) => (
          <div key={month}>
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3 capitalize">{month}</h2>
            <div className="space-y-3">
              {monthReports.map(report => (
                <div key={report.id} className="card hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      {/* Header row */}
                      <div className="flex items-center gap-3 flex-wrap mb-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[report.type] || 'bg-gray-100 text-gray-700'}`}>
                          {TYPE_LABELS[report.type] || report.type}
                        </span>
                        <span className="text-sm font-semibold text-gray-900">
                          {new Date(report.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                          {' '}à {new Date(report.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {report.sentiment && <SentimentIcon sentiment={report.sentiment} />}
                      </div>

                      {/* Links */}
                      <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                        {report.contact && (
                          <Link href={`/contacts/${report.contact.id}`} className="flex items-center gap-1 hover:text-primary-600">
                            <User className="w-3.5 h-3.5" />
                            {report.contact.firstName} {report.contact.lastName}
                          </Link>
                        )}
                        {report.company && (
                          <Link href={`/companies/${report.company.id}`} className="flex items-center gap-1 hover:text-primary-600">
                            <Building2 className="w-3.5 h-3.5" />
                            {report.company.name}
                          </Link>
                        )}
                        {report.deal && (
                          <Link href={`/deals/${report.deal.id}`} className="flex items-center gap-1 hover:text-primary-600">
                            <Briefcase className="w-3.5 h-3.5" />
                            {report.deal.title}
                          </Link>
                        )}
                        <span className="text-gray-400">par {report.user.name}</span>
                      </div>

                      {/* Summary */}
                      <p className="text-sm text-gray-700 line-clamp-2">{report.summary}</p>

                      {/* Client needs & next steps */}
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                        {report.clientNeeds && (
                          <div className="bg-blue-50 rounded-lg p-3">
                            <p className="text-xs font-semibold text-blue-700 mb-1">Besoins client</p>
                            <p className="text-sm text-blue-800 line-clamp-2">{report.clientNeeds}</p>
                          </div>
                        )}
                        {report.nextSteps && (
                          <div className="bg-green-50 rounded-lg p-3">
                            <p className="text-xs font-semibold text-green-700 mb-1">Prochaines étapes</p>
                            <p className="text-sm text-green-800 line-clamp-2">{report.nextSteps}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Link href={`/visit-reports/${report.id}`} className="p-2 hover:bg-gray-100 rounded text-sm text-gray-500 hover:text-gray-700">
                        Voir
                      </Link>
                      <Link href={`/visit-reports/${report.id}/edit`} className="p-2 hover:bg-gray-100 rounded text-sm text-gray-500 hover:text-gray-700">
                        Modifier
                      </Link>
                      <DeleteButton endpoint={`/api/visit-reports/${report.id}`} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

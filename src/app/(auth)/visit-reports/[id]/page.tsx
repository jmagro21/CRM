import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, SmilePlus, Meh, Frown, Building2, User, Briefcase, Calendar, Edit } from 'lucide-react';
import { prisma } from '@/lib/prisma';

const TYPE_LABELS: Record<string, string> = {
  visit: 'Visite client', call: 'Appel téléphonique', demo: 'Démonstration',
  event: 'Salon / Événement', video: 'Visioconférence', other: 'Autre',
};
const TYPE_COLORS: Record<string, string> = {
  visit: 'bg-blue-100 text-blue-700', call: 'bg-purple-100 text-purple-700',
  demo: 'bg-yellow-100 text-yellow-700', event: 'bg-green-100 text-green-700',
  video: 'bg-cyan-100 text-cyan-700', other: 'bg-gray-100 text-gray-700',
};

function SentimentBadge({ sentiment }: { sentiment: string | null }) {
  if (sentiment === 'positive') return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700"><SmilePlus className="w-4 h-4" />Positif</span>;
  if (sentiment === 'neutral') return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-700"><Meh className="w-4 h-4" />Neutre</span>;
  if (sentiment === 'negative') return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-700"><Frown className="w-4 h-4" />Négatif</span>;
  return null;
}

export default async function VisitReportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const report = await prisma.visitReport.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true } },
      contact: { select: { id: true, firstName: true, lastName: true, jobTitle: true } },
      company: { select: { id: true, name: true, industry: true } },
      deal: { select: { id: true, title: true, stage: true } },
    },
  });

  if (!report) notFound();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/visit-reports" className="p-2 hover:bg-gray-100 rounded">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[report.type] || 'bg-gray-100 text-gray-700'}`}>
                {TYPE_LABELS[report.type] || report.type}
              </span>
              {report.sentiment && <SentimentBadge sentiment={report.sentiment} />}
            </div>
            <h1 className="text-xl font-bold text-gray-900 mt-1 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-gray-400" />
              {new Date(report.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              {' '}à {new Date(report.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </h1>
            <p className="text-sm text-gray-400">Rédigé par {report.user.name}</p>
          </div>
        </div>
        <Link href={`/visit-reports/${id}/edit`} className="btn btn-secondary flex items-center gap-2">
          <Edit className="w-4 h-4" />
          Modifier
        </Link>
      </div>

      {/* Linked entities */}
      {(report.contact || report.company || report.deal) && (
        <div className="card">
          <div className="flex flex-wrap gap-4">
            {report.contact && (
              <Link href={`/contacts/${report.contact.id}`} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="w-9 h-9 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-sm font-bold">
                  {report.contact.firstName[0]}{report.contact.lastName[0]}
                </div>
                <div>
                  <p className="font-medium text-gray-900 text-sm">{report.contact.firstName} {report.contact.lastName}</p>
                  {report.contact.jobTitle && <p className="text-xs text-gray-400">{report.contact.jobTitle}</p>}
                </div>
              </Link>
            )}
            {report.company && (
              <Link href={`/companies/${report.company.id}`} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold">
                  {report.company.name[0]}
                </div>
                <div>
                  <p className="font-medium text-gray-900 text-sm">{report.company.name}</p>
                  {report.company.industry && <p className="text-xs text-gray-400">{report.company.industry}</p>}
                </div>
              </Link>
            )}
            {report.deal && (
              <Link href={`/deals/${report.deal.id}`} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-medium text-gray-900 text-sm">{report.deal.title}</p>
                  <p className="text-xs text-gray-400">{report.deal.stage}</p>
                </div>
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Objectives */}
      {report.objectives && (
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Objectifs de la visite</h2>
          <p className="text-gray-700 whitespace-pre-line">{report.objectives}</p>
        </div>
      )}

      {/* Summary */}
      <div className="card">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Résumé de la rencontre</h2>
        <p className="text-gray-700 whitespace-pre-line leading-relaxed">{report.summary}</p>
      </div>

      {/* Client needs */}
      {report.clientNeeds && (
        <div className="card border-l-4 border-blue-400">
          <h2 className="text-sm font-semibold text-blue-700 uppercase tracking-wide mb-3 flex items-center gap-2">
            <User className="w-4 h-4" />
            Besoins exprimés par le client
          </h2>
          <p className="text-gray-700 whitespace-pre-line leading-relaxed">{report.clientNeeds}</p>
        </div>
      )}

      {/* Next steps */}
      {report.nextSteps && (
        <div className="card border-l-4 border-green-400">
          <h2 className="text-sm font-semibold text-green-700 uppercase tracking-wide mb-3">Prochaines étapes</h2>
          <p className="text-gray-700 whitespace-pre-line leading-relaxed">{report.nextSteps}</p>
        </div>
      )}
    </div>
  );
}

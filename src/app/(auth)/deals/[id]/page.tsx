import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Edit, Building2, User, Calendar, TrendingUp, CheckSquare } from 'lucide-react';
import ActivityFeed from '@/components/ActivityFeed';

export default async function DealDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const deal = await prisma.deal.findUnique({
    where: { id },
    include: {
      company: true,
      contact: true,
      owner: { select: { id: true, name: true } },
      activities: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      tasks: {
        include: { assignedTo: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!deal) notFound();

  const STAGE_LABELS: Record<string, string> = {
    lead: 'Prospect', qualified: 'Qualifié', proposal: 'Proposition',
    negotiation: 'Négociation', won: 'Gagné', lost: 'Perdu',
  };
  const STAGE_COLORS: Record<string, string> = {
    lead: 'bg-gray-100 text-gray-700', qualified: 'bg-blue-100 text-blue-700',
    proposal: 'bg-purple-100 text-purple-700', negotiation: 'bg-yellow-100 text-yellow-700',
    won: 'bg-green-100 text-green-700', lost: 'bg-red-100 text-red-700',
  };

  const STAGES_ORDER = ['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
  const currentStageIdx = STAGES_ORDER.indexOf(deal.stage);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{deal.title}</h1>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-2xl font-semibold text-primary-600">{deal.value.toLocaleString('fr-FR')} €</span>
            <span className={`text-sm px-3 py-1 rounded-full font-medium ${STAGE_COLORS[deal.stage] || 'bg-gray-100'}`}>
              {STAGE_LABELS[deal.stage] || deal.stage}
            </span>
            {deal.probability > 0 && (
              <span className="text-sm text-gray-500">{deal.probability}% de probabilité</span>
            )}
          </div>
        </div>
        <Link href={`/deals/${id}/edit`} className="btn btn-secondary flex items-center gap-2">
          <Edit className="w-4 h-4" />
          Modifier
        </Link>
      </div>

      {/* Pipeline progress */}
      <div className="card">
        <div className="flex items-center gap-2">
          {STAGES_ORDER.slice(0, 5).map((stage, idx) => (
            <div key={stage} className="flex items-center gap-2 flex-1">
              <div className={`flex-1 h-2 rounded-full transition-colors ${
                idx <= currentStageIdx && deal.stage !== 'lost'
                  ? 'bg-primary-500'
                  : 'bg-gray-200'
              }`} />
              {idx < 4 && <div className={`w-2 h-2 rounded-full ${idx < currentStageIdx && deal.stage !== 'lost' ? 'bg-primary-500' : 'bg-gray-300'}`} />}
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-1">
          {STAGES_ORDER.slice(0, 5).map(stage => (
            <span key={stage} className={`text-xs ${deal.stage === stage ? 'text-primary-600 font-semibold' : 'text-gray-400'}`}>
              {STAGE_LABELS[stage]}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left */}
        <div className="space-y-4">
          <div className="card">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Informations</h2>
            <div className="space-y-3">
              {deal.company && (
                <div className="flex items-center gap-3 text-sm">
                  <Building2 className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <Link href={`/companies/${deal.company.id}`} className="text-primary-600 hover:underline">{deal.company.name}</Link>
                </div>
              )}
              {deal.contact && (
                <div className="flex items-center gap-3 text-sm">
                  <User className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <Link href={`/contacts/${deal.contact.id}`} className="text-primary-600 hover:underline">
                    {deal.contact.firstName} {deal.contact.lastName}
                  </Link>
                </div>
              )}
              {deal.closeDate && (
                <div className="flex items-center gap-3 text-sm">
                  <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <span className="text-gray-700">Clôture : {new Date(deal.closeDate).toLocaleDateString('fr-FR')}</span>
                </div>
              )}
              {deal.owner && (
                <div className="flex items-center gap-3 text-sm">
                  <TrendingUp className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <span className="text-gray-700">Responsable : {deal.owner.name}</span>
                </div>
              )}
            </div>
          </div>

          {deal.notes && (
            <div className="card">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Notes</h2>
              <p className="text-sm text-gray-700 whitespace-pre-line">{deal.notes}</p>
            </div>
          )}

          {deal.tasks.length > 0 && (
            <div className="card">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
                <div className="flex items-center gap-2"><CheckSquare className="w-4 h-4" /> Tâches ({deal.tasks.length})</div>
              </h2>
              <div className="space-y-2">
                {deal.tasks.map(task => (
                  <div key={task.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50">
                    <span className="text-sm text-gray-900 truncate">{task.title}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ml-2 ${
                      task.status === 'completed' ? 'bg-green-100 text-green-700' :
                      task.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {task.status === 'completed' ? 'Terminé' : task.status === 'in_progress' ? 'En cours' : 'En attente'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Activities */}
        <div className="lg:col-span-2">
          <div className="card">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Activités</h2>
            <ActivityFeed activities={deal.activities} dealId={id} />
          </div>
        </div>
      </div>
    </div>
  );
}

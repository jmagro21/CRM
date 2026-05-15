import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Edit, Building2, Mail, Phone, Briefcase, Tag, Globe, FileText, Plus } from 'lucide-react';
import ActivityFeed from '@/components/ActivityFeed';

export default async function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const contact = await prisma.contact.findUnique({
    where: { id },
    include: {
      company: true,
      tags: true,
      activities: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      deals: {
        include: { company: true },
        orderBy: { createdAt: 'desc' },
      },
      tasks: {
        include: { assignedTo: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      visitReports: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { date: 'desc' },
      },
    },
  });

  if (!contact) notFound();

  const SOURCE_LABELS: Record<string, string> = {
    website: 'Site web',
    referral: 'Recommandation',
    linkedin: 'LinkedIn',
    cold_call: 'Appel à froid',
    event: 'Événement',
    other: 'Autre',
  };

  const STAGE_LABELS: Record<string, string> = {
    lead: 'Prospect',
    qualified: 'Qualifié',
    proposal: 'Proposition',
    negotiation: 'Négociation',
    won: 'Gagné',
    lost: 'Perdu',
  };

  const STAGE_COLORS: Record<string, string> = {
    lead: 'bg-gray-100 text-gray-700',
    qualified: 'bg-blue-100 text-blue-700',
    proposal: 'bg-purple-100 text-purple-700',
    negotiation: 'bg-yellow-100 text-yellow-700',
    won: 'bg-green-100 text-green-700',
    lost: 'bg-red-100 text-red-700',
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-lg font-bold">
              {contact.firstName[0]}{contact.lastName[0]}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{contact.firstName} {contact.lastName}</h1>
              {contact.jobTitle && <p className="text-gray-500">{contact.jobTitle}</p>}
            </div>
          </div>
          {contact.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3 ml-15">
              {contact.tags.map(tag => (
                <span key={tag.id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: tag.color + '20', color: tag.color }}>
                  <Tag className="w-3 h-3" />
                  {tag.name}
                </span>
              ))}
            </div>
          )}
        </div>
        <Link href={`/contacts/${id}/edit`} className="btn btn-secondary flex items-center gap-2">
          <Edit className="w-4 h-4" />
          Modifier
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Info panel */}
        <div className="space-y-4">
          <div className="card">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Informations</h2>
            <div className="space-y-3">
              {contact.email && (
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <a href={`mailto:${contact.email}`} className="text-primary-600 hover:underline truncate">{contact.email}</a>
                </div>
              )}
              {contact.phone && (
                <div className="flex items-center gap-3 text-sm">
                  <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <a href={`tel:${contact.phone}`} className="text-gray-900 hover:text-primary-600">{contact.phone}</a>
                </div>
              )}
              {contact.company && (
                <div className="flex items-center gap-3 text-sm">
                  <Building2 className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <Link href={`/companies/${contact.company.id}`} className="text-primary-600 hover:underline">
                    {contact.company.name}
                  </Link>
                </div>
              )}
              {contact.source && (
                <div className="flex items-center gap-3 text-sm">
                  <Globe className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <span className="text-gray-700">{SOURCE_LABELS[contact.source] || contact.source}</span>
                </div>
              )}
            </div>
          </div>

          {contact.notes && (
            <div className="card">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Notes</h2>
              <p className="text-sm text-gray-700 whitespace-pre-line">{contact.notes}</p>
            </div>
          )}

          {/* Deals */}
          {contact.deals.length > 0 && (
            <div className="card">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Deals ({contact.deals.length})</h2>
              <div className="space-y-2">
                {contact.deals.map(deal => (
                  <Link key={deal.id} href={`/deals/${deal.id}`} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 group">
                    <div className="flex items-center gap-2 min-w-0">
                      <Briefcase className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                      <span className="text-sm text-gray-900 truncate group-hover:text-primary-600">{deal.title}</span>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STAGE_COLORS[deal.stage] || 'bg-gray-100'}`}>
                      {STAGE_LABELS[deal.stage] || deal.stage}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Activities + Tasks */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Activités</h2>
            <ActivityFeed activities={contact.activities} contactId={id} />
          </div>

          {contact.tasks.length > 0 && (
            <div className="card">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Tâches ({contact.tasks.length})</h2>
              <div className="space-y-2">
                {contact.tasks.map(task => (
                  <div key={task.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50">
                    <span className="text-sm text-gray-900">{task.title}</span>
                    <div className="flex items-center gap-2">
                      {task.assignedTo && <span className="text-xs text-gray-400">{task.assignedTo.name}</span>}
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        task.status === 'completed' ? 'bg-green-100 text-green-700' :
                        task.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {task.status === 'completed' ? 'Terminé' : task.status === 'in_progress' ? 'En cours' : 'En attente'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Visit Reports */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Comptes-rendus ({contact.visitReports.length})
              </h2>
              <Link href={`/visit-reports/new?contactId=${id}`} className="flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium">
                <Plus className="w-3.5 h-3.5" />
                Ajouter
              </Link>
            </div>
            {contact.visitReports.length === 0 ? (
              <p className="text-sm text-gray-400 italic">Aucun compte-rendu</p>
            ) : (
              <div className="space-y-3">
                {contact.visitReports.map(r => (
                  <Link key={r.id} href={`/visit-reports/${r.id}`} className="block p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-900">
                        {new Date(r.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                      <span className="text-xs text-gray-400">{r.user.name}</span>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">{r.summary}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

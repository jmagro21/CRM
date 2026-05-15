import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Edit, Mail, Phone, Globe, MapPin, Users, Briefcase, Tag, FileText, Plus } from 'lucide-react';
import ActivityFeed from '@/components/ActivityFeed';

export default async function CompanyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      tags: true,
      contacts: { orderBy: { lastName: 'asc' } },
      deals: {
        include: { contact: true },
        orderBy: { createdAt: 'desc' },
      },
      activities: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      visitReports: {
        include: { user: { select: { id: true, name: true } }, contact: { select: { id: true, firstName: true, lastName: true } } },
        orderBy: { date: 'desc' },
      },
    },
  });

  if (!company) notFound();

  const STAGE_LABELS: Record<string, string> = {
    lead: 'Prospect', qualified: 'Qualifié', proposal: 'Proposition',
    negotiation: 'Négociation', won: 'Gagné', lost: 'Perdu',
  };
  const STAGE_COLORS: Record<string, string> = {
    lead: 'bg-gray-100 text-gray-700', qualified: 'bg-blue-100 text-blue-700',
    proposal: 'bg-purple-100 text-purple-700', negotiation: 'bg-yellow-100 text-yellow-700',
    won: 'bg-green-100 text-green-700', lost: 'bg-red-100 text-red-700',
  };

  const totalDealValue = company.deals.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center text-lg font-bold">
              {company.name[0]}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{company.name}</h1>
              <p className="text-gray-500">{[company.industry, company.size].filter(Boolean).join(' · ')}</p>
            </div>
          </div>
          {company.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {company.tags.map(tag => (
                <span key={tag.id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: tag.color + '20', color: tag.color }}>
                  <Tag className="w-3 h-3" />
                  {tag.name}
                </span>
              ))}
            </div>
          )}
        </div>
        <Link href={`/companies/${id}/edit`} className="btn btn-secondary flex items-center gap-2">
          <Edit className="w-4 h-4" />
          Modifier
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card text-center">
          <p className="text-2xl font-bold text-gray-900">{company.contacts.length}</p>
          <p className="text-sm text-gray-500">Contacts</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-gray-900">{company.deals.length}</p>
          <p className="text-sm text-gray-500">Deals</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-gray-900">{totalDealValue.toLocaleString('fr-FR')} €</p>
          <p className="text-sm text-gray-500">Valeur totale</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left */}
        <div className="space-y-4">
          <div className="card">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Informations</h2>
            <div className="space-y-3">
              {company.email && (
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <a href={`mailto:${company.email}`} className="text-primary-600 hover:underline truncate">{company.email}</a>
                </div>
              )}
              {company.phone && (
                <div className="flex items-center gap-3 text-sm">
                  <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <span>{company.phone}</span>
                </div>
              )}
              {company.website && (
                <div className="flex items-center gap-3 text-sm">
                  <Globe className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline truncate">{company.website}</a>
                </div>
              )}
              {company.address && (
                <div className="flex items-center gap-3 text-sm">
                  <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <span>{company.address}</span>
                </div>
              )}
            </div>
          </div>

          {company.notes && (
            <div className="card">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Notes</h2>
              <p className="text-sm text-gray-700 whitespace-pre-line">{company.notes}</p>
            </div>
          )}

          {/* Contacts list */}
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Contacts ({company.contacts.length})</h2>
              <Link href={`/contacts/new`} className="text-xs text-primary-600 hover:underline">+ Ajouter</Link>
            </div>
            <div className="space-y-2">
              {company.contacts.map(contact => (
                <Link key={contact.id} href={`/contacts/${contact.id}`} className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 group">
                  <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-medium text-gray-600 flex-shrink-0">
                    {contact.firstName[0]}{contact.lastName[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate group-hover:text-primary-600">{contact.firstName} {contact.lastName}</p>
                    {contact.jobTitle && <p className="text-xs text-gray-400 truncate">{contact.jobTitle}</p>}
                  </div>
                </Link>
              ))}
              {company.contacts.length === 0 && <p className="text-sm text-gray-400 italic">Aucun contact</p>}
            </div>
          </div>
        </div>

        {/* Right */}
        <div className="lg:col-span-2 space-y-6">
          {/* Deals */}
          {company.deals.length > 0 && (
            <div className="card">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Deals ({company.deals.length})</h2>
              <div className="space-y-2">
                {company.deals.map(deal => (
                  <Link key={deal.id} href={`/deals/${deal.id}`} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 group border border-gray-100">
                    <div className="flex items-center gap-3 min-w-0">
                      <Briefcase className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate group-hover:text-primary-600">{deal.title}</p>
                        {deal.contact && <p className="text-xs text-gray-400">{deal.contact.firstName} {deal.contact.lastName}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-sm font-semibold text-gray-900">{deal.value.toLocaleString('fr-FR')} €</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STAGE_COLORS[deal.stage] || 'bg-gray-100'}`}>
                        {STAGE_LABELS[deal.stage] || deal.stage}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="card">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Activités</h2>
            <ActivityFeed activities={company.activities} companyId={id} />
          </div>

          {/* Visit Reports */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Comptes-rendus ({company.visitReports.length})
              </h2>
              <Link href={`/visit-reports/new?companyId=${id}`} className="flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium">
                <Plus className="w-3.5 h-3.5" />
                Ajouter
              </Link>
            </div>
            {company.visitReports.length === 0 ? (
              <p className="text-sm text-gray-400 italic">Aucun compte-rendu</p>
            ) : (
              <div className="space-y-3">
                {company.visitReports.map(r => (
                  <Link key={r.id} href={`/visit-reports/${r.id}`} className="block p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-900">
                        {new Date(r.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                        {r.contact && <span className="text-gray-500 font-normal"> · {r.contact.firstName} {r.contact.lastName}</span>}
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

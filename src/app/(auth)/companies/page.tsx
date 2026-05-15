import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Plus, Globe, Mail, Phone, MapPin, Edit, Eye, Users, TrendingUp } from 'lucide-react';
import DeleteButton from '@/components/DeleteButton';

export default async function CompaniesPage() {
  const companies = await prisma.company.findMany({
    include: {
      _count: {
        select: { contacts: true, deals: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Entreprises</h1>
        <Link href="/companies/new" className="btn btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Nouvelle entreprise
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {companies.map((company) => (
          <div key={company.id} className="card hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <Link href={`/companies/${company.id}`} className="text-lg font-semibold hover:text-primary-600 transition-colors">{company.name}</Link>
              <div className="flex gap-2">
                <Link href={`/companies/${company.id}`} className="p-2 hover:bg-gray-100 rounded" title="Voir">
                  <Eye className="w-4 h-4 text-gray-600" />
                </Link>
                <Link href={`/companies/${company.id}/edit`} className="p-2 hover:bg-gray-100 rounded" title="Modifier">
                </Link>
                <DeleteButton endpoint={`/api/companies/${company.id}`} />
              </div>
            </div>

            <div className="space-y-2 text-sm text-gray-600">
              {company.industry && (
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  {company.industry}
                </div>
              )}
              {company.website && (
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  <a href={company.website.startsWith('http') ? company.website : `https://${company.website}`} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                    {company.website}
                  </a>
                </div>
              )}
              {company.email && (
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  {company.email}
                </div>
              )}
              {company.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  {company.phone}
                </div>
              )}
              {company.address && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  {company.address}
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between text-sm">
              <div className="flex items-center gap-1 text-gray-500">
                <Users className="w-4 h-4" />
                {company._count.contacts} contacts
              </div>
              <div className="flex items-center gap-1 text-gray-500">
                <TrendingUp className="w-4 h-4" />
                {company._count.deals} deals
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

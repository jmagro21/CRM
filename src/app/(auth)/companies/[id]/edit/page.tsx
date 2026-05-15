import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import CompanyForm from '@/components/CompanyForm';
import { notFound } from 'next/navigation';

export default async function EditCompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [company, tags] = await Promise.all([
    prisma.company.findUnique({ where: { id }, include: { tags: true } }),
    prisma.tag.findMany({ orderBy: { name: 'asc' } }),
  ]);

  if (!company) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/companies" className="p-2 hover:bg-gray-100 rounded">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Modifier l'entreprise</h1>
      </div>

      <div className="card max-w-2xl">
        <CompanyForm
          companyId={id}
          tags={tags}
          initialData={{
            name: company.name,
            website: company.website,
            industry: company.industry,
            size: company.size,
            phone: company.phone,
            email: company.email,
            address: company.address,
            notes: company.notes,
            tagIds: company.tags.map(t => t.id),
          }}
        />
      </div>
    </div>
  );
}

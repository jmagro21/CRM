import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import CompanyForm from '@/components/CompanyForm';

export default async function NewCompanyPage() {
  const tags = await prisma.tag.findMany({ orderBy: { name: 'asc' } });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/companies" className="p-2 hover:bg-gray-100 rounded">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Nouvelle entreprise</h1>
      </div>

      <div className="card max-w-2xl">
        <CompanyForm tags={tags} />
      </div>
    </div>
  );
}

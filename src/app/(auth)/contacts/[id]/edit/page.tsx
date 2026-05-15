import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import ContactForm from '@/components/ContactForm';
import { notFound } from 'next/navigation';

export default async function EditContactPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [contact, companies, tags] = await Promise.all([
    prisma.contact.findUnique({ where: { id }, include: { tags: true } }),
    prisma.company.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.tag.findMany({ orderBy: { name: 'asc' } }),
  ]);

  if (!contact) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/contacts" className="p-2 hover:bg-gray-100 rounded">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Modifier le contact</h1>
      </div>

      <div className="card max-w-2xl">
        <ContactForm
          companies={companies}
          tags={tags}
          contactId={id}
          initialData={{
            firstName: contact.firstName,
            lastName: contact.lastName,
            email: contact.email,
            phone: contact.phone,
            jobTitle: contact.jobTitle,
            companyId: contact.companyId,
            source: contact.source,
            notes: contact.notes,
            tagIds: contact.tags.map(t => t.id),
          }}
        />
      </div>
    </div>
  );
}

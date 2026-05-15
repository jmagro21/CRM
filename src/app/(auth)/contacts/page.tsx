import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Plus, Mail, Phone, Building2, Edit, Eye } from 'lucide-react';
import DeleteButton from '@/components/DeleteButton';

export default async function ContactsPage() {
  const contacts = await prisma.contact.findMany({
    include: { company: true },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Contacts</h1>
        <Link href="/contacts/new" className="btn btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Nouveau contact
        </Link>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Nom</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Email</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Téléphone</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Entreprise</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Poste</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((contact) => (
                <tr key={contact.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="font-medium">{contact.firstName} {contact.lastName}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Mail className="w-4 h-4" />
                      {contact.email || '-'}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Phone className="w-4 h-4" />
                      {contact.phone || '-'}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Building2 className="w-4 h-4" />
                      {contact.company?.name || '-'}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-600">{contact.jobTitle || '-'}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/contacts/${contact.id}`} className="p-2 hover:bg-gray-100 rounded" title="Voir">
                        <Eye className="w-4 h-4 text-gray-600" />
                      </Link>
                      <Link href={`/contacts/${contact.id}/edit`} className="p-2 hover:bg-gray-100 rounded" title="Modifier">
                        <Edit className="w-4 h-4 text-gray-600" />
                      </Link>
                      <DeleteButton endpoint={`/api/contacts/${contact.id}`} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

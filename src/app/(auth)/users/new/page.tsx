import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import UserForm from '@/components/UserForm';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function NewUserPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  const decoded = token ? verifyToken(token) : null;
  if (!decoded || decoded.role !== 'admin') redirect('/users');

  const managers = await prisma.user.findMany({
    select: { id: true, name: true, jobTitle: true },
    orderBy: { name: 'asc' },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/users" className="p-2 hover:bg-gray-100 rounded">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Ajouter un membre</h1>
      </div>
      <div className="card max-w-2xl">
        <UserForm managers={managers} />
      </div>
    </div>
  );
}

import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import UserForm from '@/components/UserForm';
import { notFound, redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  const decoded = token ? verifyToken(token) : null;
  if (!decoded || decoded.role !== 'admin') redirect('/users');

  const { id } = await params;

  const [user, allUsers] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, role: true, jobTitle: true, managerId: true, authProvider: true },
    }),
    prisma.user.findMany({
      where: { id: { not: id } },
      select: { id: true, name: true, jobTitle: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  if (!user) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/users" className="p-2 hover:bg-gray-100 rounded">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Modifier {user.name}</h1>
      </div>
      <div className="card max-w-2xl">
        <UserForm
          managers={allUsers}
          userId={id}
          initialData={{
            name: user.name,
            email: user.email,
            role: user.role,
            jobTitle: user.jobTitle,
            managerId: user.managerId,
            authProvider: user.authProvider,
          }}
        />
      </div>
    </div>
  );
}

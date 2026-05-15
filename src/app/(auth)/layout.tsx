import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyToken } from '@/lib/auth';
import Sidebar from '@/components/Sidebar';
import { prisma } from '@/lib/prisma';

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  const decoded = token ? verifyToken(token) : null;
  
  if (!decoded) {
    redirect('/login');
  }

  const [currentUser, ...statsRaw] = await Promise.all([
    prisma.user.findUnique({ where: { id: decoded.userId }, select: { name: true, email: true, role: true } }),
    prisma.contact.count(),
    prisma.company.count(),
    prisma.deal.count(),
    prisma.deal.aggregate({
      _sum: { value: true },
      where: { stage: 'won' },
    }),
    prisma.task.count({ where: { status: 'pending' } }),
  ]);

  if (!currentUser) redirect('/login');

  const stats = statsRaw;

  return (
    <html lang="fr">
      <body className="min-h-screen bg-gray-50">
        <div className="flex">
          <Sidebar role={currentUser.role} userName={currentUser.name} />
          <main className="flex-1 ml-64 p-8">
            <div className="max-w-7xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
                <div className="card">
                  <div className="text-sm text-gray-500">Contacts</div>
                  <div className="text-3xl font-bold text-primary-600">{stats[0]}</div>
                </div>
                <div className="card">
                  <div className="text-sm text-gray-500">Entreprises</div>
                  <div className="text-3xl font-bold text-green-600">{stats[1]}</div>
                </div>
                <div className="card">
                  <div className="text-sm text-gray-500">Deals</div>
                  <div className="text-3xl font-bold text-blue-600">{stats[2]}</div>
                </div>
                <div className="card">
                  <div className="text-sm text-gray-500">Revenus</div>
                  <div className="text-3xl font-bold text-purple-600">
                    {stats[3]._sum.value?.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }) || '0€'}
                  </div>
                </div>
                <div className="card">
                  <div className="text-sm text-gray-500">Tâches</div>
                  <div className="text-3xl font-bold text-orange-600">{stats[4]}</div>
                </div>
              </div>
              {children}
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}

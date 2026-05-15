import { prisma } from '@/lib/prisma';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

export default async function DashboardContent() {
  const [recentContacts, recentDeals, recentTasks] = await Promise.all([
    prisma.contact.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { company: true },
    }),
    prisma.deal.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { company: true, contact: true },
    }),
    prisma.task.findMany({
      take: 5,
      where: { status: 'pending' },
      orderBy: { dueDate: 'asc' },
      include: { contact: true, company: true },
    }),
  ]);

  const dealStages = await prisma.deal.groupBy({
    by: ['stage'],
    _count: { id: true },
    _sum: { value: true },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline Overview */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Pipeline de vente</h2>
          <div className="space-y-3">
            {dealStages.map((stage) => (
              <div key={stage.stage} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{
                      backgroundColor:
                        stage.stage === 'lead'
                          ? '#60a5fa'
                          : stage.stage === 'qualified'
                          ? '#34d399'
                          : stage.stage === 'proposal'
                          ? '#fbbf24'
                          : stage.stage === 'negotiation'
                          ? '#f97316'
                          : stage.stage === 'won'
                          ? '#10b981'
                          : '#ef4444',
                    }}
                  />
                  <span className="capitalize text-sm text-gray-700">{stage.stage}</span>
                </div>
                <div className="text-sm">
                  <span className="font-medium">{stage._count.id}</span>
                  <span className="text-gray-500 mx-2">•</span>
                  <span className="text-gray-600">
                    {stage._sum.value?.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Tasks */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Tâches à faire</h2>
          <div className="space-y-3">
            {recentTasks.length === 0 ? (
              <p className="text-gray-500 text-sm">Aucune tâche en attente</p>
            ) : (
              recentTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div>
                    <p className="text-sm font-medium">{task.title}</p>
                    <p className="text-xs text-gray-500">
                      {task.contact?.firstName} {task.contact?.lastName}
                    </p>
                  </div>
                  {task.dueDate && (
                    <span className="text-xs text-gray-500">
                      {formatDistanceToNow(new Date(task.dueDate), { locale: fr })}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Contacts */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Derniers contacts</h2>
          <div className="space-y-3">
            {recentContacts.map((contact) => (
              <div key={contact.id} className="flex items-center justify-between py-2 border-b last:border-0">
                <div>
                  <p className="text-sm font-medium">
                    {contact.firstName} {contact.lastName}
                  </p>
                  <p className="text-xs text-gray-500">{contact.email}</p>
                </div>
                {contact.company && (
                  <span className="text-xs bg-gray-100 px-2 py-1 rounded">{contact.company.name}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Recent Deals */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Derniers deals</h2>
          <div className="space-y-3">
            {recentDeals.map((deal) => (
              <div key={deal.id} className="flex items-center justify-between py-2 border-b last:border-0">
                <div>
                  <p className="text-sm font-medium">{deal.title}</p>
                  <p className="text-xs text-gray-500">
                    {deal.company?.name} • {deal.contact?.firstName} {deal.contact?.lastName}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">
                    {deal.value.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
                  </p>
                  <p className="text-xs text-gray-500 capitalize">{deal.stage}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

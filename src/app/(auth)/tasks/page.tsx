import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Plus, Calendar, User, Building2, Briefcase, Edit, GitBranch } from 'lucide-react';
import DeleteButton from '@/components/DeleteButton';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default async function TasksPage() {
  const tasks = await prisma.task.findMany({
    include: {
      contact: true,
      company: true,
      deal: true,
      assignedTo: true,
      parent: { select: { id: true, title: true } },
      _count: { select: { subtasks: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const priorityColors = {
    low: 'bg-green-100 text-green-700',
    medium: 'bg-yellow-100 text-yellow-700',
    high: 'bg-orange-100 text-orange-700',
    urgent: 'bg-red-100 text-red-700',
  };

  const statusColors = {
    pending: 'bg-gray-100 text-gray-700',
    in_progress: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Tâches</h1>
        <Link href="/tasks/new" className="btn btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Nouvelle tâche
        </Link>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Titre</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Statut</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Priorité</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Échéance</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Assigné à</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Lié à</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="font-medium">{task.title}</div>
                    {task.parent && (
                      <div className="text-xs text-gray-400 mt-0.5">
                        ↳ <Link href={`/tasks/${task.parent.id}/edit`} className="hover:underline">{task.parent.title}</Link>
                      </div>
                    )}
                    {task.description && <div className="text-xs text-gray-500 mt-1">{task.description}</div>}
                    {task._count.subtasks > 0 && (
                      <div className="flex items-center gap-1 text-xs text-blue-600 mt-1">
                        <GitBranch className="w-3 h-3" />
                        {task._count.subtasks} sous-tâche{task._count.subtasks > 1 ? 's' : ''}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[task.status] || 'bg-gray-100'}`}>
                      {task.status === 'pending' ? 'En attente' : task.status === 'in_progress' ? 'En cours' : task.status === 'completed' ? 'Terminée' : 'Annulée'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${priorityColors[task.priority] || 'bg-gray-100'}`}>
                      {task.priority === 'low' ? 'Basse' : task.priority === 'medium' ? 'Moyenne' : task.priority === 'high' ? 'Haute' : 'Urgente'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {task.dueDate ? (
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(task.dueDate), 'dd MMM yyyy', { locale: fr })}
                      </div>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {task.assignedTo ? (
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <User className="w-4 h-4" />
                        {task.assignedTo.name}
                      </div>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="space-y-1">
                      {task.contact && (
                        <div className="flex items-center gap-1 text-xs text-gray-600">
                          <User className="w-3 h-3" />
                          <Link href={`/contacts/${task.contact.id}/edit`} className="hover:underline">
                            {task.contact.firstName} {task.contact.lastName}
                          </Link>
                        </div>
                      )}
                      {task.company && (
                        <div className="flex items-center gap-1 text-xs text-gray-600">
                          <Building2 className="w-3 h-3" />
                          <Link href={`/companies/${task.company.id}/edit`} className="hover:underline">
                            {task.company.name}
                          </Link>
                        </div>
                      )}
                      {task.deal && (
                        <div className="flex items-center gap-1 text-xs text-gray-600">
                          <Briefcase className="w-3 h-3" />
                          <Link href={`/deals/${task.deal.id}/edit`} className="hover:underline">
                            {task.deal.title}
                          </Link>
                        </div>
                      )}
                      {!task.contact && !task.company && !task.deal && (
                        <span className="text-gray-400">-</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/tasks/${task.id}/edit`} className="p-2 hover:bg-gray-100 rounded">
                        <Edit className="w-4 h-4 text-gray-600" />
                      </Link>
                      <DeleteButton endpoint={`/api/tasks/${task.id}`} />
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

import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import TaskForm from '@/components/TaskForm';
import { notFound } from 'next/navigation';

export default async function EditTaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [task, contacts, companies, deals, users, parentTasks] = await Promise.all([
    prisma.task.findUnique({ where: { id } }),
    prisma.contact.findMany({ select: { id: true, firstName: true, lastName: true }, orderBy: { lastName: 'asc' } }),
    prisma.company.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.deal.findMany({ select: { id: true, title: true }, orderBy: { title: 'asc' } }),
    prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    // Exclude current task and its own subtasks as potential parents
    prisma.task.findMany({ where: { parentTaskId: null, id: { not: id } }, select: { id: true, title: true }, orderBy: { title: 'asc' } }),
  ]);

  if (!task) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/tasks" className="p-2 hover:bg-gray-100 rounded">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Modifier la tâche</h1>
      </div>

      <div className="card max-w-2xl">
        <TaskForm
          contacts={contacts}
          companies={companies}
          deals={deals}
          users={users}
          parentTasks={parentTasks}
          taskId={id}
          initialData={{
            title: task.title,
            description: task.description,
            status: task.status,
            priority: task.priority,
            dueDate: task.dueDate,
            contactId: task.contactId,
            companyId: task.companyId,
            dealId: task.dealId,
            assignedToId: task.assignedToId,
            parentTaskId: task.parentTaskId,
          }}
        />
      </div>
    </div>
  );
}

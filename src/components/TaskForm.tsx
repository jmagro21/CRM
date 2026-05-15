'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Contact { id: string; firstName: string; lastName: string; }
interface Company { id: string; name: string; }
interface Deal { id: string; title: string; }
interface User { id: string; name: string; }
interface ParentTask { id: string; title: string; }

interface TaskFormProps {
  contacts: Contact[];
  companies: Company[];
  deals: Deal[];
  users: User[];
  parentTasks: ParentTask[];
  taskId?: string;
  initialData?: {
    title: string;
    description: string | null;
    status: string;
    priority: string;
    dueDate: Date | null;
    contactId: string | null;
    companyId: string | null;
    dealId: string | null;
    assignedToId: string | null;
    parentTaskId: string | null;
  };
}

export default function TaskForm({ contacts, companies, deals, users, parentTasks, taskId, initialData }: TaskFormProps) {
  const [formData, setFormData] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    status: initialData?.status || 'pending',
    priority: initialData?.priority || 'medium',
    dueDate: initialData?.dueDate ? new Date(initialData.dueDate).toISOString().split('T')[0] : '',
    contactId: initialData?.contactId || null as string | null,
    companyId: initialData?.companyId || null as string | null,
    dealId: initialData?.dealId || null as string | null,
    assignedToId: initialData?.assignedToId || null as string | null,
    parentTaskId: initialData?.parentTaskId || null as string | null,
  });
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (taskId) {
        await fetch(`/api/tasks/${taskId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      } else {
        await fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      }
      router.push('/tasks');
      router.refresh();
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Titre *</label>
        <input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="input" required />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
        <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="input" rows={3} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
          <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className="input">
            <option value="pending">En attente</option>
            <option value="in_progress">En cours</option>
            <option value="completed">Terminée</option>
            <option value="cancelled">Annulée</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Priorité</label>
          <select value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })} className="input">
            <option value="low">Basse</option>
            <option value="medium">Moyenne</option>
            <option value="high">Haute</option>
            <option value="urgent">Urgente</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Date d'échéance</label>
        <input type="date" value={formData.dueDate} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} className="input" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Contact</label>
          <select value={formData.contactId || ''} onChange={(e) => setFormData({ ...formData, contactId: e.target.value || null })} className="input">
            <option value="">Aucun</option>
            {contacts.map((c) => (<option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Entreprise</label>
          <select value={formData.companyId || ''} onChange={(e) => setFormData({ ...formData, companyId: e.target.value || null })} className="input">
            <option value="">Aucune</option>
            {companies.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Deal</label>
          <select value={formData.dealId || ''} onChange={(e) => setFormData({ ...formData, dealId: e.target.value || null })} className="input">
            <option value="">Aucun</option>
            {deals.map((d) => (<option key={d.id} value={d.id}>{d.title}</option>))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Assigné à</label>
          <select value={formData.assignedToId || ''} onChange={(e) => setFormData({ ...formData, assignedToId: e.target.value || null })} className="input">
            <option value="">Aucun</option>
            {users.map((u) => (<option key={u.id} value={u.id}>{u.name}</option>))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Tâche parente (sous-tâche de…)</label>
        <select value={formData.parentTaskId || ''} onChange={(e) => setFormData({ ...formData, parentTaskId: e.target.value || null })} className="input">
          <option value="">— Tâche principale —</option>
          {parentTasks.map((t) => (<option key={t.id} value={t.id}>{t.title}</option>))}
        </select>
      </div>

      <div className="flex gap-4 pt-4">
        <button type="submit" disabled={loading} className="btn btn-primary">{loading ? 'Enregistrement...' : 'Enregistrer'}</button>
        <button type="button" onClick={() => router.back()} className="btn btn-secondary">Annuler</button>
      </div>
    </form>
  );
}

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Company { id: string; name: string; }
interface Contact { id: string; firstName: string; lastName: string; }
interface User { id: string; name: string; }

interface DealFormProps {
  companies: Company[];
  contacts: Contact[];
  users: User[];
  dealId?: string;
  initialData?: {
    title: string;
    value: number;
    stage: string;
    probability: number;
    closeDate: Date | null;
    companyId: string | null;
    contactId: string | null;
    ownerId: string | null;
    notes: string | null;
  };
}

export default function DealForm({ companies, contacts, users, dealId, initialData }: DealFormProps) {
  const [formData, setFormData] = useState({
    title: initialData?.title || '',
    value: initialData?.value?.toString() || '',
    stage: initialData?.stage || 'lead',
    probability: initialData?.probability?.toString() || '20',
    closeDate: initialData?.closeDate ? new Date(initialData.closeDate).toISOString().split('T')[0] : '',
    companyId: initialData?.companyId || null as string | null,
    contactId: initialData?.contactId || null as string | null,
    ownerId: initialData?.ownerId || null as string | null,
    notes: initialData?.notes || '',
  });
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (dealId) {
        await fetch(`/api/deals/${dealId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      } else {
        await fetch('/api/deals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      }
      router.push('/deals');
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

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Valeur (€) *</label>
          <input type="number" step="0.01" value={formData.value} onChange={(e) => setFormData({ ...formData, value: e.target.value })} className="input" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Étape</label>
          <select value={formData.stage} onChange={(e) => setFormData({ ...formData, stage: e.target.value })} className="input">
            <option value="lead">Prospect</option>
            <option value="qualified">Qualifié</option>
            <option value="proposal">Proposition</option>
            <option value="negotiation">Négociation</option>
            <option value="won">Gagné</option>
            <option value="lost">Perdu</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Probabilité (%)</label>
          <input type="number" min="0" max="100" value={formData.probability} onChange={(e) => setFormData({ ...formData, probability: e.target.value })} className="input" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date de clôture</label>
          <input type="date" value={formData.closeDate} onChange={(e) => setFormData({ ...formData, closeDate: e.target.value })} className="input" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Entreprise</label>
          <select value={formData.companyId || ''} onChange={(e) => setFormData({ ...formData, companyId: e.target.value || null })} className="input">
            <option value="">Aucune</option>
            {companies.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Contact</label>
          <select value={formData.contactId || ''} onChange={(e) => setFormData({ ...formData, contactId: e.target.value || null })} className="input">
            <option value="">Aucun</option>
            {contacts.map((c) => (<option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Responsable</label>
          <select value={formData.ownerId || ''} onChange={(e) => setFormData({ ...formData, ownerId: e.target.value || null })} className="input">
            <option value="">Aucun</option>
            {users.map((u) => (<option key={u.id} value={u.id}>{u.name}</option>))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
        <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="input" rows={3} />
      </div>

      <div className="flex gap-4 pt-4">
        <button type="submit" disabled={loading} className="btn btn-primary">{loading ? 'Enregistrement...' : 'Enregistrer'}</button>
        <button type="button" onClick={() => router.back()} className="btn btn-secondary">Annuler</button>
      </div>
    </form>
  );
}

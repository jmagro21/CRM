'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SmilePlus, Meh, Frown } from 'lucide-react';

interface Contact { id: string; firstName: string; lastName: string }
interface Company { id: string; name: string }
interface Deal { id: string; title: string }

interface VisitReportFormProps {
  reportId?: string;
  contacts?: Contact[];
  companies?: Company[];
  deals?: Deal[];
  initialData?: {
    date: string;
    type: string;
    objectives: string | null;
    summary: string;
    clientNeeds: string | null;
    nextSteps: string | null;
    sentiment: string | null;
    contactId: string | null;
    companyId: string | null;
    dealId: string | null;
  };
}

const VISIT_TYPES = [
  { value: 'visit', label: 'Visite client' },
  { value: 'call', label: 'Appel téléphonique' },
  { value: 'demo', label: 'Démonstration' },
  { value: 'event', label: 'Salon / Événement' },
  { value: 'video', label: 'Visioconférence' },
  { value: 'other', label: 'Autre' },
];

const SENTIMENTS = [
  { value: 'positive', label: 'Positif', icon: SmilePlus, color: 'text-green-600 bg-green-50 border-green-200' },
  { value: 'neutral', label: 'Neutre', icon: Meh, color: 'text-yellow-600 bg-yellow-50 border-yellow-200' },
  { value: 'negative', label: 'Négatif', icon: Frown, color: 'text-red-600 bg-red-50 border-red-200' },
];

export default function VisitReportForm({ reportId, contacts = [], companies = [], deals = [], initialData }: VisitReportFormProps) {
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 16);

  const [formData, setFormData] = useState({
    date: initialData?.date ? new Date(initialData.date).toISOString().slice(0, 16) : today,
    type: initialData?.type || 'visit',
    objectives: initialData?.objectives || '',
    summary: initialData?.summary || '',
    clientNeeds: initialData?.clientNeeds || '',
    nextSteps: initialData?.nextSteps || '',
    sentiment: initialData?.sentiment || '',
    contactId: initialData?.contactId || '',
    companyId: initialData?.companyId || '',
    dealId: initialData?.dealId || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.summary.trim()) { setError('Le résumé est requis'); return; }
    setLoading(true);
    setError('');

    const payload = {
      ...formData,
      objectives: formData.objectives || null,
      clientNeeds: formData.clientNeeds || null,
      nextSteps: formData.nextSteps || null,
      sentiment: formData.sentiment || null,
      contactId: formData.contactId || null,
      companyId: formData.companyId || null,
      dealId: formData.dealId || null,
    };

    try {
      const res = await fetch(reportId ? `/api/visit-reports/${reportId}` : '/api/visit-reports', {
        method: reportId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Erreur lors de l\'enregistrement');
        return;
      }
      router.push('/visit-reports');
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

      {/* Date + Type */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date et heure *</label>
          <input
            type="datetime-local"
            value={formData.date}
            onChange={e => setFormData({ ...formData, date: e.target.value })}
            className="input"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Type de contact</label>
          <select value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })} className="input">
            {VISIT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      </div>

      {/* Links */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Contact</label>
          <select value={formData.contactId} onChange={e => setFormData({ ...formData, contactId: e.target.value })} className="input">
            <option value="">Aucun</option>
            {contacts.map(c => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Entreprise</label>
          <select value={formData.companyId} onChange={e => setFormData({ ...formData, companyId: e.target.value })} className="input">
            <option value="">Aucune</option>
            {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Deal associé</label>
          <select value={formData.dealId} onChange={e => setFormData({ ...formData, dealId: e.target.value })} className="input">
            <option value="">Aucun</option>
            {deals.map(d => <option key={d.id} value={d.id}>{d.title}</option>)}
          </select>
        </div>
      </div>

      {/* Objectives */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Objectifs de la visite</label>
        <textarea
          value={formData.objectives}
          onChange={e => setFormData({ ...formData, objectives: e.target.value })}
          className="input resize-none"
          rows={2}
          placeholder="Que souhaitiez-vous accomplir lors de cette rencontre ?"
        />
      </div>

      {/* Summary */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Résumé de la rencontre *</label>
        <textarea
          value={formData.summary}
          onChange={e => setFormData({ ...formData, summary: e.target.value })}
          className="input resize-none"
          rows={4}
          placeholder="Décrivez le déroulement de la rencontre, les points abordés, les décisions prises…"
          required
        />
      </div>

      {/* Client Needs */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Besoins exprimés par le client</label>
        <textarea
          value={formData.clientNeeds}
          onChange={e => setFormData({ ...formData, clientNeeds: e.target.value })}
          className="input resize-none"
          rows={3}
          placeholder="Quels sont les besoins, attentes ou problématiques exprimés par le client ?"
        />
      </div>

      {/* Next Steps */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Prochaines étapes</label>
        <textarea
          value={formData.nextSteps}
          onChange={e => setFormData({ ...formData, nextSteps: e.target.value })}
          className="input resize-none"
          rows={2}
          placeholder="Actions à réaliser, relances à prévoir, rendez-vous à planifier…"
        />
      </div>

      {/* Sentiment */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Ressenti général</label>
        <div className="flex gap-3">
          <button type="button" onClick={() => setFormData({ ...formData, sentiment: '' })}
            className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${!formData.sentiment ? 'bg-gray-100 border-gray-300 text-gray-700' : 'border-gray-200 text-gray-400 hover:bg-gray-50'}`}>
            Non défini
          </button>
          {SENTIMENTS.map(s => (
            <button
              key={s.value}
              type="button"
              onClick={() => setFormData({ ...formData, sentiment: s.value })}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${formData.sentiment === s.value ? s.color + ' border-current' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
            >
              <s.icon className="w-4 h-4" />
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-4 pt-2 border-t border-gray-100">
        <button type="submit" disabled={loading} className="btn btn-primary">
          {loading ? 'Enregistrement…' : reportId ? 'Mettre à jour' : 'Créer le compte-rendu'}
        </button>
        <button type="button" onClick={() => router.back()} className="btn btn-secondary">
          Annuler
        </button>
      </div>
    </form>
  );
}

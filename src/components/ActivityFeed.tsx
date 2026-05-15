'use client';

import { useState } from 'react';
import { Phone, Mail, MessageSquare, Users, Trash2, Plus, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useRouter } from 'next/navigation';

const ACTIVITY_TYPES = [
  { value: 'note', label: 'Note', icon: MessageSquare, color: 'bg-gray-100 text-gray-600' },
  { value: 'call', label: 'Appel', icon: Phone, color: 'bg-blue-100 text-blue-600' },
  { value: 'email', label: 'Email', icon: Mail, color: 'bg-purple-100 text-purple-600' },
  { value: 'meeting', label: 'Réunion', icon: Users, color: 'bg-green-100 text-green-600' },
];

interface Activity {
  id: string;
  type: string;
  title: string;
  description: string | null;
  createdAt: string | Date;
  user: { id: string; name: string };
}

interface ActivityFeedProps {
  activities: Activity[];
  contactId?: string;
  companyId?: string;
  dealId?: string;
}

export default function ActivityFeed({ activities: initial, contactId, companyId, dealId }: ActivityFeedProps) {
  const router = useRouter();
  const [activities, setActivities] = useState<Activity[]>(initial);
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState('note');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);

    try {
      const res = await fetch('/api/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          title,
          description: description || null,
          contactId: contactId || null,
          companyId: companyId || null,
          dealId: dealId || null,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setActivities([created, ...activities]);
        setTitle('');
        setDescription('');
        setShowForm(false);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/activities/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setActivities(activities.filter(a => a.id !== id));
    }
  };

  return (
    <div className="space-y-4">
      {/* Add activity button / form */}
      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 font-medium"
        >
          <Plus className="w-4 h-4" />
          Ajouter une activité
        </button>
      ) : (
        <form onSubmit={handleAdd} className="bg-gray-50 rounded-xl p-4 space-y-3 border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              {ACTIVITY_TYPES.map(t => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    type === t.value ? t.color + ' ring-2 ring-offset-1 ring-current' : 'bg-white text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <t.icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setShowForm(false)} className="p-1 hover:bg-gray-200 rounded">
              <X className="w-4 h-4 text-gray-500" />
            </button>
          </div>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Titre de l'activité…"
            className="input text-sm"
            required
            autoFocus
          />
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Description (optionnel)…"
            className="input text-sm resize-none"
            rows={3}
          />
          <div className="flex gap-2">
            <button type="submit" disabled={loading} className="btn btn-primary text-sm py-1.5">
              {loading ? 'Ajout…' : 'Ajouter'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary text-sm py-1.5">
              Annuler
            </button>
          </div>
        </form>
      )}

      {/* Feed */}
      <div className="space-y-3">
        {activities.length === 0 && (
          <p className="text-sm text-gray-400 italic">Aucune activité enregistrée</p>
        )}
        {activities.map(activity => {
          const typeInfo = ACTIVITY_TYPES.find(t => t.value === activity.type) || ACTIVITY_TYPES[0];
          return (
            <div key={activity.id} className="flex gap-3 group">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${typeInfo.color}`}>
                <typeInfo.icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-sm font-medium text-gray-900">{activity.title}</span>
                    <span className="ml-2 text-xs text-gray-400">
                      par {activity.user.name} • {formatDistanceToNow(new Date(activity.createdAt), { locale: fr, addSuffix: true })}
                    </span>
                  </div>
                  <button
                    onClick={() => handleDelete(activity.id)}
                    className="p-1 hover:bg-red-50 hover:text-red-500 rounded opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {activity.description && (
                  <p className="text-sm text-gray-600 mt-1 whitespace-pre-line">{activity.description}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Manager {
  id: string;
  name: string;
  jobTitle: string | null;
}

interface UserFormProps {
  managers: Manager[];
  userId?: string;
  initialData?: {
    name: string;
    email: string;
    role: string;
    jobTitle: string | null;
    managerId: string | null;
    authProvider: string;
  };
}

const ROLES = [
  { value: 'user', label: 'Utilisateur', color: 'text-green-700' },
  { value: 'manager', label: 'Manager', color: 'text-blue-700' },
  { value: 'admin', label: 'Administrateur', color: 'text-purple-700' },
];

export default function UserForm({ managers, userId, initialData }: UserFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    email: initialData?.email || '',
    password: '',
    role: initialData?.role || 'user',
    jobTitle: initialData?.jobTitle || '',
    managerId: initialData?.managerId || '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isEdit = !!userId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const body = {
      name: formData.name,
      email: formData.email,
      role: formData.role,
      jobTitle: formData.jobTitle || null,
      managerId: formData.managerId || null,
      ...(formData.password ? { password: formData.password } : {}),
    };

    try {
      const res = await fetch(isEdit ? `/api/users/${userId}` : '/api/users', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Une erreur est survenue');
        return;
      }

      router.push('/users');
      router.refresh();
    } catch {
      setError('Erreur réseau');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nom complet *</label>
          <input
            type="text"
            required
            value={formData.name}
            onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
            className="input"
            placeholder="Jean Dupont"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Poste</label>
          <input
            type="text"
            value={formData.jobTitle}
            onChange={e => setFormData(p => ({ ...p, jobTitle: e.target.value }))}
            className="input"
            placeholder="Responsable commercial"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
        <input
          type="email"
          required
          value={formData.email}
          onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
          className="input"
          placeholder="jean@entreprise.com"
          disabled={isEdit && initialData?.authProvider === 'ldap'}
        />
        {isEdit && initialData?.authProvider === 'ldap' && (
          <p className="text-xs text-gray-400 mt-1">Email géré par l&apos;annuaire LDAP</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {isEdit ? 'Nouveau mot de passe (laisser vide pour conserver)' : 'Mot de passe'}
          {!isEdit && ' *'}
        </label>
        <input
          type="password"
          required={!isEdit && initialData?.authProvider !== 'ldap'}
          value={formData.password}
          onChange={e => setFormData(p => ({ ...p, password: e.target.value }))}
          className="input"
          placeholder={isEdit ? '••••••••' : 'Minimum 8 caractères'}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Rôle *</label>
          <select
            value={formData.role}
            onChange={e => setFormData(p => ({ ...p, role: e.target.value }))}
            className="input"
          >
            {ROLES.map(r => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Manager / Responsable</label>
          <select
            value={formData.managerId}
            onChange={e => setFormData(p => ({ ...p, managerId: e.target.value }))}
            className="input"
          >
            <option value="">— Aucun (niveau racine) —</option>
            {managers.map(m => (
              <option key={m.id} value={m.id}>
                {m.name}{m.jobTitle ? ` — ${m.jobTitle}` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={loading} className="btn btn-primary">
          {loading ? 'Enregistrement…' : isEdit ? 'Enregistrer' : 'Créer l\'utilisateur'}
        </button>
        <button type="button" onClick={() => router.back()} className="btn btn-secondary">
          Annuler
        </button>
      </div>
    </form>
  );
}

'use client';

import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from 'recharts';
import { Download } from 'lucide-react';

interface ReportData {
  dealsByStage: { stage: string; count: number; value: number }[];
  tasksByStatus: { status: string; count: number }[];
  contactsByMonth: { month: string; count: number }[];
  topCompanies: { name: string; deals: number; value: number }[];
}

const STAGE_LABELS: Record<string, string> = {
  lead: 'Prospect', qualified: 'Qualifié', proposal: 'Proposition',
  negotiation: 'Négo.', won: 'Gagné', lost: 'Perdu',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente', in_progress: 'En cours', completed: 'Terminé', cancelled: 'Annulé',
};

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function ReportsPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/reports')
      .then(r => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Chargement des rapports…</div>;
  }

  if (!data) return null;

  const stageChartData = data.dealsByStage.map(d => ({
    name: STAGE_LABELS[d.stage] || d.stage,
    Valeur: d.value,
    Nombre: d.count,
  }));

  const taskPieData = data.tasksByStatus.map(d => ({
    name: STATUS_LABELS[d.status] || d.status,
    value: d.count,
  }));

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rapports</h1>
          <p className="text-gray-500">Vue d&apos;ensemble de vos performances commerciales</p>
        </div>
        <div className="flex gap-2">
          <a href="/api/export/contacts" className="btn btn-secondary flex items-center gap-2 text-sm">
            <Download className="w-4 h-4" />
            Export contacts
          </a>
          <a href="/api/export/companies" className="btn btn-secondary flex items-center gap-2 text-sm">
            <Download className="w-4 h-4" />
            Export entreprises
          </a>
        </div>
      </div>

      {/* Deals by stage */}
      <div className="card">
        <h2 className="text-base font-semibold text-gray-800 mb-6">Pipeline par étape — Valeur (€)</h2>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={stageChartData} margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip formatter={(v: number) => [`${v.toLocaleString('fr-FR')} €`, 'Valeur']} />
            <Bar dataKey="Valeur" fill="#6366f1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tasks by status */}
        <div className="card">
          <h2 className="text-base font-semibold text-gray-800 mb-6">Tâches par statut</h2>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={taskPieData} cx="50%" cy="50%" innerRadius={60} outerRadius={95} dataKey="value" paddingAngle={3}>
                {taskPieData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Contacts by month */}
        <div className="card">
          <h2 className="text-base font-semibold text-gray-800 mb-6">Nouveaux contacts par mois</h2>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={data.contactsByMonth} margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} name="Contacts" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top companies */}
      {data.topCompanies.length > 0 && (
        <div className="card">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Top entreprises (par valeur deals)</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-100">
                  <th className="pb-3 font-medium">Entreprise</th>
                  <th className="pb-3 font-medium text-right">Deals</th>
                  <th className="pb-3 font-medium text-right">Valeur totale</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {data.topCompanies.map((company, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="py-3 font-medium text-gray-900">{company.name}</td>
                    <td className="py-3 text-right text-gray-600">{company.deals}</td>
                    <td className="py-3 text-right font-semibold text-primary-600">{company.value.toLocaleString('fr-FR')} €</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

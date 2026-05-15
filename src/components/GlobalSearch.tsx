'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Search, User, Building2, Briefcase, CheckSquare, X } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface SearchResults {
  contacts: { id: string; firstName: string; lastName: string; email: string; jobTitle?: string }[];
  companies: { id: string; name: string; industry?: string }[];
  deals: { id: string; title: string; stage: string }[];
  tasks: { id: string; title: string; status: string }[];
}

export default function GlobalSearch() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(async (q: string) => {
    if (q.length < 2) { setResults(null); setOpen(false); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data);
        setOpen(true);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(query), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, search]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const navigate = (path: string) => {
    setQuery('');
    setOpen(false);
    router.push(path);
  };

  const total = results ? results.contacts.length + results.companies.length + results.deals.length + results.tasks.length : 0;

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => results && setOpen(true)}
          placeholder="Rechercher contacts, entreprises…"
          className="w-full pl-9 pr-8 py-2 text-sm bg-gray-100 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-primary-500 transition-colors"
        />
        {query && (
          <button onClick={() => { setQuery(''); setResults(null); setOpen(false); }} className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 hover:bg-gray-200 rounded">
            <X className="w-3.5 h-3.5 text-gray-400" />
          </button>
        )}
      </div>

      {open && results && (
        <div className="absolute top-full mt-1 w-full bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden z-50 max-h-96 overflow-y-auto">
          {total === 0 ? (
            <p className="px-4 py-3 text-sm text-gray-500">Aucun résultat pour &quot;{query}&quot;</p>
          ) : (
            <>
              {results.contacts.length > 0 && (
                <Section label="Contacts">
                  {results.contacts.map(c => (
                    <Result key={c.id} icon={<User className="w-4 h-4" />} onClick={() => navigate(`/contacts/${c.id}`)}>
                      <span className="font-medium">{c.firstName} {c.lastName}</span>
                      {c.jobTitle && <span className="text-gray-400"> · {c.jobTitle}</span>}
                    </Result>
                  ))}
                </Section>
              )}
              {results.companies.length > 0 && (
                <Section label="Entreprises">
                  {results.companies.map(c => (
                    <Result key={c.id} icon={<Building2 className="w-4 h-4" />} onClick={() => navigate(`/companies/${c.id}`)}>
                      <span className="font-medium">{c.name}</span>
                      {c.industry && <span className="text-gray-400"> · {c.industry}</span>}
                    </Result>
                  ))}
                </Section>
              )}
              {results.deals.length > 0 && (
                <Section label="Deals">
                  {results.deals.map(d => (
                    <Result key={d.id} icon={<Briefcase className="w-4 h-4" />} onClick={() => navigate(`/deals/${d.id}`)}>
                      <span className="font-medium">{d.title}</span>
                      <span className="text-gray-400"> · {d.stage}</span>
                    </Result>
                  ))}
                </Section>
              )}
              {results.tasks.length > 0 && (
                <Section label="Tâches">
                  {results.tasks.map(t => (
                    <Result key={t.id} icon={<CheckSquare className="w-4 h-4" />} onClick={() => navigate(`/tasks/${t.id}/edit`)}>
                      <span className="font-medium">{t.title}</span>
                    </Result>
                  ))}
                </Section>
              )}
            </>
          )}
          {loading && <div className="px-4 py-2 text-xs text-gray-400">Recherche…</div>}
        </div>
      )}
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="px-3 py-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wide bg-gray-50">{label}</p>
      {children}
    </div>
  );
}

function Result({ icon, onClick, children }: { icon: React.ReactNode; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-left text-sm transition-colors"
    >
      <span className="text-gray-400 flex-shrink-0">{icon}</span>
      <span className="truncate">{children}</span>
    </button>
  );
}

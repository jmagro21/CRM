'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Building2,
  TrendingUp,
  CheckSquare,
  UserCog,
  LogOut,
  BarChart2,
  FileText,
} from 'lucide-react';
import GlobalSearch from './GlobalSearch';

const mainNavigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Contacts', href: '/contacts', icon: Users },
  { name: 'Entreprises', href: '/companies', icon: Building2 },
  { name: 'Deals', href: '/deals', icon: TrendingUp },
  { name: 'Tâches', href: '/tasks', icon: CheckSquare },
  { name: 'Comptes-rendus', href: '/visit-reports', icon: FileText },
  { name: 'Équipe', href: '/users', icon: UserCog },
  { name: 'Rapports', href: '/reports', icon: BarChart2 },
];

interface SidebarProps {
  role: string;
  userName: string;
}

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

export default function Sidebar({ role, userName }: SidebarProps) {
  const pathname = usePathname();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  return (
    <aside className="fixed top-0 left-0 z-40 h-screen w-64 bg-white border-r border-gray-200">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-200">
        <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
          <TrendingUp className="w-6 h-6 text-white" />
        </div>
        <span className="text-xl font-bold text-gray-900">CRM</span>
      </div>

      <div className="px-4 py-3 border-b border-gray-100">
        <GlobalSearch />
      </div>

      <nav className="p-4 space-y-1">
        {mainNavigation.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href + '/'));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
        <div className="flex items-center gap-3 mb-3 px-2">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 ${
            role === 'admin' ? 'bg-purple-500' : role === 'manager' ? 'bg-blue-500' : 'bg-green-500'
          }`}>
            {getInitials(userName)}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-gray-900 truncate">{userName}</div>
            <div className={`text-xs ${role === 'admin' ? 'text-purple-600' : role === 'manager' ? 'text-blue-600' : 'text-green-600'}`}>
              {role === 'admin' ? 'Administrateur' : role === 'manager' ? 'Manager' : 'Utilisateur'}
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-sm font-medium text-gray-700 hover:bg-red-50 hover:text-red-700 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          Déconnexion
        </button>
        <div className="mt-3 pt-3 border-t border-gray-100 text-center">
          <span className="text-xs text-gray-400 font-medium tracking-wide">Heimdall-Security</span>
        </div>
      </div>
    </aside>
  );
}

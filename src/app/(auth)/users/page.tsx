import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { Plus, Edit, Users, ChevronRight } from 'lucide-react';
import DeleteButton from '@/components/DeleteButton';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

type UserNode = {
  id: string;
  name: string;
  email: string;
  role: string;
  jobTitle: string | null;
  managerId: string | null;
  authProvider: string;
  subordinates: UserNode[];
};

const roleBadge: Record<string, string> = {
  admin: 'bg-purple-100 text-purple-700',
  manager: 'bg-blue-100 text-blue-700',
  user: 'bg-green-100 text-green-700',
};

const roleLabel: Record<string, string> = {
  admin: 'Admin',
  manager: 'Manager',
  user: 'Utilisateur',
};

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function OrgNode({ user, depth, isAdmin }: { user: UserNode; depth: number; isAdmin: boolean }) {
  const hasChildren = user.subordinates.length > 0;

  return (
    <div className={depth > 0 ? 'ml-8 mt-2' : ''}>
      <div className="flex items-start gap-3 p-3 bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-shadow group">
        {/* Avatar */}
        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0 ${
          user.role === 'admin' ? 'bg-purple-500' :
          user.role === 'manager' ? 'bg-blue-500' : 'bg-green-500'
        }`}>
          {getInitials(user.name)}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-gray-900 truncate">{user.name}</span>
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${roleBadge[user.role] || 'bg-gray-100 text-gray-700'}`}>
              {roleLabel[user.role] || user.role}
            </span>
            {user.authProvider === 'ldap' && (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">AD</span>
            )}
          </div>
          {user.jobTitle && <div className="text-xs text-gray-500 mt-0.5">{user.jobTitle}</div>}
          <div className="text-xs text-gray-400">{user.email}</div>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Link href={`/users/${user.id}/edit`} className="p-1.5 hover:bg-gray-100 rounded">
              <Edit className="w-4 h-4 text-gray-500" />
            </Link>
            <DeleteButton endpoint={`/api/users/${user.id}`} />
          </div>
        )}
      </div>

      {hasChildren && (
        <div className="border-l-2 border-gray-200 ml-5 pl-2 mt-1">
          {user.subordinates.map(sub => (
            <OrgNode key={sub.id} user={sub} depth={depth + 1} isAdmin={isAdmin} />
          ))}
        </div>
      )}
    </div>
  );
}

function buildTree(users: Omit<UserNode, 'subordinates'>[]): UserNode[] {
  const map = new Map<string, UserNode>();
  users.forEach(u => map.set(u.id, { ...u, subordinates: [] }));

  const roots: UserNode[] = [];
  map.forEach(user => {
    if (user.managerId && map.has(user.managerId)) {
      map.get(user.managerId)!.subordinates.push(user);
    } else {
      roots.push(user);
    }
  });
  return roots;
}

export default async function UsersPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  const decoded = token ? verifyToken(token) : null;
  const isAdmin = decoded?.role === 'admin';

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      jobTitle: true,
      managerId: true,
      authProvider: true,
    },
    orderBy: { name: 'asc' },
  });

  const tree = buildTree(users);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Équipe</h1>
          <p className="text-sm text-gray-500 mt-1">{users.length} membre{users.length > 1 ? 's' : ''}</p>
        </div>
        {isAdmin && (
          <Link href="/users/new" className="btn btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Ajouter un membre
          </Link>
        )}
      </div>

      {/* Org chart */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <ChevronRight className="w-4 h-4 text-gray-400" />
          <h2 className="font-semibold text-gray-700">Organigramme</h2>
        </div>
        <div className="space-y-2">
          {tree.map(root => (
            <OrgNode key={root.id} user={root} depth={0} isAdmin={isAdmin} />
          ))}
          {tree.length === 0 && (
            <p className="text-gray-400 text-sm text-center py-6">Aucun membre dans l&apos;équipe</p>
          )}
        </div>
      </div>

      {/* Flat list for quick overview */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-4 h-4 text-gray-400" />
          <h2 className="font-semibold text-gray-700">Tous les membres</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 px-4 text-sm font-medium text-gray-500">Nom</th>
                <th className="text-left py-2 px-4 text-sm font-medium text-gray-500">Poste</th>
                <th className="text-left py-2 px-4 text-sm font-medium text-gray-500">Rôle</th>
                <th className="text-left py-2 px-4 text-sm font-medium text-gray-500">Connexion</th>
                {isAdmin && <th className="text-right py-2 px-4 text-sm font-medium text-gray-500">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                        user.role === 'admin' ? 'bg-purple-500' :
                        user.role === 'manager' ? 'bg-blue-500' : 'bg-green-500'
                      }`}>
                        {getInitials(user.name)}
                      </div>
                      <div>
                        <div className="font-medium text-sm">{user.name}</div>
                        <div className="text-xs text-gray-400">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">{user.jobTitle || '—'}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${roleBadge[user.role] || 'bg-gray-100 text-gray-700'}`}>
                      {roleLabel[user.role] || user.role}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      user.authProvider === 'ldap' ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {user.authProvider === 'ldap' ? 'Active Directory' : 'Local'}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/users/${user.id}/edit`} className="p-2 hover:bg-gray-100 rounded">
                          <Edit className="w-4 h-4 text-gray-600" />
                        </Link>
                        <DeleteButton endpoint={`/api/users/${user.id}`} />
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

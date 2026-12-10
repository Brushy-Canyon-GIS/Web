import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { NEVER_EXPIRES } from '../../types/rbac';
import type { AdminUserRow, AppRole } from '../../types/rbac';
import { fetchAdminUsers, updateUserAccess } from '../../utils/adminUsers';
import { OrganizationsPanel } from './OrganizationsPanel';
import { UserRoleEditorModal } from './UserRoleEditorModal';

/**
 * Describes when a paid user's access ends.
 * The date comes from the database (effective_expires_at):
 * the user's individual override if present or their organization's date.
 * `source` displays which.
 */
function formatPaidExpiration(user: AdminUserRow): {
  label: string;
  isExpired: boolean;
  source: string;
} {
  if (user.role !== 'paid_user') {
    return { label: 'N/A', isExpired: false, source: '' };
  }
  if (!user.effective_expires_at) {
    return { label: 'Never', isExpired: false, source: '' };
  }
  const source = user.override_expires_at ? 'individual override' : 'organization';
  if (user.effective_expires_at === NEVER_EXPIRES) {
    return { label: 'Never', isExpired: false, source };
  }
  const date = new Date(user.effective_expires_at);
  const isExpired = date.getTime() <= Date.now();
  return {
    label: date.toLocaleString(),
    isExpired,
    source,
  };
}

/**
 * What a user can actually do.
 * Worked out from the stored role plus the expiration date, so a paid user whose
 * organization has expired reads "Expired" rather than "paid_user",
 * and goes back to "Active" on its own if the date is extended.
 */
type AccessStatus = 'administrator' | 'active' | 'expired' | 'no_access';

const ACCESS_STATUSES: AccessStatus[] = ['administrator', 'active', 'expired', 'no_access'];

const ACCESS_LABELS: Record<AccessStatus, string> = {
  administrator: 'Administrator',
  active: 'Active',
  expired: 'Expired',
  no_access: 'No access',
};

function getAccessStatus(user: AdminUserRow): AccessStatus {
  if (user.role === 'administrator') return 'administrator';
  if (user.role === 'free_user') return 'no_access';
  return formatPaidExpiration(user).isExpired ? 'expired' : 'active';
}

export const AdminUsersPanel: React.FC = () => {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [search, setSearch] = useState<string>('');
  const [accessFilter, setAccessFilter] = useState<'all' | AccessStatus>('all');
  const [selectedUser, setSelectedUser] = useState<AdminUserRow | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchAdminUsers();
      setUsers(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesAccess = accessFilter === 'all' || getAccessStatus(u) === accessFilter;
      const matchesQuery =
        !q ||
        (u.email?.toLowerCase().includes(q) ?? false) ||
        (u.full_name?.toLowerCase().includes(q) ?? false) ||
        (u.organization_name?.toLowerCase().includes(q) ?? false) ||
        u.id.toLowerCase().includes(q);
      return matchesAccess && matchesQuery;
    });
  }, [users, search, accessFilter]);

  const handleSaveRole = async (payload: {
    userId: string;
    role: AppRole;
    expiresAt: string | null;
  }) => {
    await updateUserAccess({
      userId: payload.userId,
      role: payload.role,
      expiresAt: payload.role === 'paid_user' ? payload.expiresAt : null,
    });
    await loadUsers();
    setToast('User access updated.');
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 text-gray-900">
      <div className="mx-auto max-w-6xl rounded-xl bg-white p-6 shadow">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1>Admin · Users &amp; Access</h1>
            <p className="text-sm text-gray-500">
              See who has access, promote administrators, and manage expiration dates.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadUsers()}
              className="rounded border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Refresh
            </button>
            <Link
              to="/"
              className="rounded bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-gray-800"
            >
              Back to Map
            </Link>
          </div>
        </div>

        {toast && (
          <div className="mt-4 rounded border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
            {toast}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email, name, organization, or ID..."
            className="w-full max-w-sm rounded border border-gray-300 px-3 py-2 text-sm"
          />
          <select
            value={accessFilter}
            onChange={(e) => setAccessFilter(e.target.value as 'all' | AccessStatus)}
            className="rounded border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="all">All access</option>
            {ACCESS_STATUSES.map((status) => (
              <option key={status} value={status}>
                {ACCESS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-gray-200">
          {loading ? (
            <div className="p-8 text-center text-sm text-gray-500">Loading users...</div>
          ) : error ? (
            <div className="p-8 text-center text-sm text-red-600">{error}</div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">No matching users.</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th>Organization</th>
                  <th>Access</th>
                  <th>Expires</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredUsers.map((user) => {
                  const exp = formatPaidExpiration(user);
                  const access = getAccessStatus(user);
                  return (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">
                          {user.full_name || '—'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {user.email ?? user.id}
                        </div>
                      </td>
                      <td>
                        {user.organization_name ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span>
                          {ACCESS_LABELS[access]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            exp.isExpired
                              ? 'font-medium text-red-600'
                              : 'text-gray-700'
                          }
                        >
                          {exp.label}
                          {exp.isExpired ? ' (expired)' : ''}
                        </span>
                        {exp.source && (
                          <div>{exp.source}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(user)}
                          className="rounded border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
                        >
                          Edit Access
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <UserRoleEditorModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onSave={handleSaveRole}
        />
      </div>

      {/* Organizations and their access codes. Reload the users when one changes,
          because an organization's expiration date is its members' default. */}
      <OrganizationsPanel onChanged={() => void loadUsers()} />
    </div>
  );
};
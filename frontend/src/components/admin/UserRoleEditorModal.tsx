import React, { useEffect, useState } from 'react';
import { NEVER_EXPIRES } from '../../types/rbac';
import type { AdminUserRow, AppRole } from '../../types/rbac';
import { fromDatetimeLocalValue, toDatetimeLocalValue } from '../../utils/datetime';

interface UserRoleEditorModalProps {
  user: AdminUserRow | null;
  onClose: () => void;
  onSave: (payload: {
    userId: string;
    role: AppRole;
    // The override: ISO timestamp, NEVER_EXPIRES, or null (inherit)
    expiresAt: string | null;
  }) => Promise<void>;
}

/**
 * How a paid user's expiration is decided.
 * By default, people inherit their organization's date.
 * An admin can override that for individuals.
 */
type ExpirationMode = 'inherit' | 'date' | 'never';

/**
 * What an admin can choose.
 * The stored roles are paid_user, administrator and free_user.
 * free_user means "no access", so it is offered as revoking access rather than as a kind of account.
 */
const ACCESS_OPTIONS: { value: AppRole; label: string }[] = [
  { value: 'paid_user', label: 'Member' },
  { value: 'administrator', label: 'Administrator' },
  { value: 'free_user', label: 'Revoke access' },
];

export const UserRoleEditorModal: React.FC<UserRoleEditorModalProps> = ({
  user,
  onClose,
  onSave,
}) => {
  const [role, setRole] = useState<AppRole>('free_user');
  const [expirationMode, setExpirationMode] = useState<ExpirationMode>('inherit');
  const [expiresLocal, setExpiresLocal] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setRole(user.role);
    if (user.override_expires_at === null) {
      setExpirationMode('inherit');
      setExpiresLocal('');
    } else if (user.override_expires_at === NEVER_EXPIRES) {
      setExpirationMode('never');
      setExpiresLocal('');
    } else {
      setExpirationMode('date');
      setExpiresLocal(toDatetimeLocalValue(user.override_expires_at));
    }
    setError(null);
  }, [user]);

  if (!user) return null;

  const isPaidUser = role === 'paid_user';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      // The override is only used for paid_user. null means to use the organization's date.
      let expiresAt: string | null = null;
      if (isPaidUser && expirationMode === 'never') {
        expiresAt = NEVER_EXPIRES;
      } else if (isPaidUser && expirationMode === 'date') {
        expiresAt = fromDatetimeLocalValue(expiresLocal);
      }

      await onSave({
        userId: user.id,
        role,
        expiresAt,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save changes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-user-role-title"
    >
      <div className="w-full max-w-md rounded-lg bg-white p-6 text-gray-900 shadow-xl">
        <h2 id="edit-user-role-title" className="text-lg font-semibold">
          Edit User Access
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          {user.full_name ? `${user.full_name} · ` : ''}
          {user.email ?? user.id}
        </p>
        {user.organization_name && (
          <p>
            Organization: {user.organization_name}
          </p>
        )}
        <p className="mt-0.5 text-xs text-gray-400">
          Email and full name are managed via Supabase Auth.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Access
            </label>
            <select
              value={role}
              onChange={(e) => {
                const nextRole = e.target.value as AppRole;
                setRole(nextRole);
                if (nextRole !== 'paid_user') {
                  setExpirationMode('inherit');
                  setExpiresLocal('');
                }
              }}
              className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
            >
              {ACCESS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {role === 'free_user' && (
              <p>
                This person will not be able to use the site. Their organization
                is kept, so access can be restored later.
              </p>
            )}
          </div>

          {isPaidUser && (
            <div className="space-y-2 rounded border border-gray-200 bg-gray-50 p-3">
              <label>
                Expiration override
              </label>
              <select
                value={expirationMode}
                onChange={(e) => setExpirationMode(e.target.value as ExpirationMode)}
              >
                <option value="inherit">Use the organization&apos;s date</option>
                <option value="date">Set a date for this person</option>
                <option value="never">Never expires</option>
              </select>

              {expirationMode === 'inherit' && (
                <p>
                  {user.organization_expires_at
                    ? `Organization expires ${new Date(user.organization_expires_at).toLocaleString()}.`
                    : 'This user has no organization, so their access does not expire.'}
                </p>
              )}

              {expirationMode === 'date' && (
                <div>
                  <label className="block text-xs font-medium text-gray-600">
                    Expiration Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={expiresLocal}
                    onChange={(e) => setExpiresLocal(e.target.value)}
                    required
                    className="mt-1 w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="rounded bg-red-50 p-2 text-xs text-red-700">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
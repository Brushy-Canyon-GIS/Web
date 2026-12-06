import React, { useEffect, useState } from 'react';
import type { Organization, OrganizationInput } from '../../types/rbac';
import { fromDatetimeLocalValue, toDatetimeLocalValue } from '../../utils/datetime';

interface OrganizationEditorModalProps {
  isOpen: boolean;
  /** The organization being edited, or null to create a new one. */
  organization: Organization | null;
  onClose: () => void;
  onSave: (payload: OrganizationInput) => Promise<void>;
}

/**
 * Create/Edit form for an organization.
 * The access code is not a field here.
 * The database generates the code when the organization is created.
 */
export const OrganizationEditorModal: React.FC<OrganizationEditorModalProps> = ({
  isOpen,
  organization,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState<string>('');
  const [maxUsers, setMaxUsers] = useState<string>('');
  const [expiresLocal, setExpiresLocal] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Reset the form each time it opens, filled in when editing and blank when creating.
  useEffect(() => {
    if (!isOpen) return;
    setName(organization?.name ?? '');
    setMaxUsers(organization ? String(organization.max_users) : '');
    setExpiresLocal(toDatetimeLocalValue(organization?.expires_at ?? null));
    setError(null);
  }, [isOpen, organization]);

  if (!isOpen) return null;

  // The limit cannot drop below the number of people already signed up.
  const minUsers = Math.max(1, organization?.user_count ?? 1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const expiresAt = fromDatetimeLocalValue(expiresLocal);
      if (!expiresAt) {
        throw new Error('Enter a valid expiration date and time.');
      }

      await onSave({ name, maxUsers: Number(maxUsers), expiresAt });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save changes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-organization-title"
    >
      <div>
        <h2 id="edit-organization-title">
          {organization ? 'Edit Organization' : 'New Organization'}
        </h2>
        <p>
          {organization
            ? 'Changing the expiration date changes it for everyone in the organization (except people with an individual override).'
            : 'An access code is generated automatically when you save.'}
        </p>

        <form onSubmit={handleSubmit}>
          <div>
            <label>
              Organization name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div>
            <label>
              Maximum users
            </label>
            <input
              type="number"
              min={minUsers}
              step={1}
              value={maxUsers}
              onChange={(e) => setMaxUsers(e.target.value)}
              required
            />
            {organization && (
              <p>
                {organization.user_count} signed up so far.
              </p>
            )}
          </div>

          <div>
            <label>
              Expiration date &amp; time
            </label>
            <input
              type="datetime-local"
              value={expiresLocal}
              onChange={(e) => setExpiresLocal(e.target.value)}
              required
            />
          </div>

          {error && (
            <p>{error}</p>
          )}

          <div>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
            >
              {saving ? 'Saving...' : organization ? 'Save Changes' : 'Create Organization'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

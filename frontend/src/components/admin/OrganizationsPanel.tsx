import React, { useCallback, useEffect, useState } from 'react';
import type { Organization, OrganizationInput } from '../../types/rbac';
import {
  createOrganization,
  fetchOrganizations,
  formatAccessCode,
  getOrganizationStatus,
  regenerateAccessCode,
  updateOrganization,
} from '../../utils/organizations';
import { OrganizationEditorModal } from './OrganizationEditorModal';

interface OrganizationsPanelProps {
  /**
   * Called after an organization changes.
   * Changing an organization can change its members' expiration, so the user table should reload.
   */
  onChanged?: () => void;
}

/**
 * Admin section for creating organizations and their access codes.
 * Rendered below the user table on the /admins page.
 * Sign-ups require one of these codes and the organization's expiration date is
 * the default expiration for everyone who joined with its code.
 */
export const OrganizationsPanel: React.FC<OrganizationsPanelProps> = ({ onChanged }) => {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null); // loading the list failed
  const [actionError, setActionError] = useState<string | null>(null); // a button action failed
  const [toast, setToast] = useState<string | null>(null);

  // The editor is open when `editorOpen` is true. `editing` is null when creating.
  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<Organization | null>(null);

  const loadOrganizations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setOrganizations(await fetchOrganizations());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load organizations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrganizations();
  }, [loadOrganizations]);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  const openEditor = (organization: Organization | null) => {
    setEditing(organization);
    setEditorOpen(true);
  };

  const handleSave = async (payload: OrganizationInput) => {
    if (editing) {
      await updateOrganization(editing.id, payload);
    } else {
      await createOrganization(payload);
    }
    await loadOrganizations();
    onChanged?.();
    showToast(editing ? 'Organization updated.' : 'Organization created.');
  };

  const handleRegenerate = async (organization: Organization) => {
    const confirmed = window.confirm(
      `Generate a new access code for ${organization.name}? The current code will stop working for new sign-ups. People who already joined keep their access.`
    );
    if (!confirmed) return;

    setActionError(null);
    try {
      await regenerateAccessCode(organization.id);
      await loadOrganizations();
      showToast('New access code generated.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to generate a new code');
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(formatAccessCode(code));
      showToast('Access code copied.');
    } catch {
      setActionError('Could not copy to the clipboard. Select the code and copy it manually.');
    }
  };

  return (
    <div>
      <div>
        <div>
          <h2>Organizations &amp; Access Codes</h2>
          <p>
            People sign up with their organization&apos;s code and get paid access until it
            expires.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openEditor(null)}
        >
          New Organization
        </button>
      </div>

      {toast && (
        <div>
          {toast}
        </div>
      )}

      {actionError && (
        <div>
          {actionError}
        </div>
      )}

      <div>
        {loading ? (
          <div>Loading organizations...</div>
        ) : error ? (
          <div>{error}</div>
        ) : organizations.length === 0 ? (
          <div>
            No organizations yet. Create one to get an access code.
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Organization</th>
                <th>Access Code</th>
                <th>Users</th>
                <th>Expires</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {organizations.map((org) => {
                const status = getOrganizationStatus(org);
                return (
                  <tr key={org.id}>
                    <td>{org.name}</td>
                    <td>
                      <span>
                        {formatAccessCode(org.access_code)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(org.access_code)}
                      >
                        Copy
                      </button>
                    </td>
                    <td>
                      {org.user_count} / {org.max_users}
                    </td>
                    <td>
                      {new Date(org.expires_at).toLocaleString()}
                    </td>
                    <td>
                      <span>
                        {status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => openEditor(org)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRegenerate(org)}
                      >
                        New Code
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <OrganizationEditorModal
        isOpen={editorOpen}
        organization={editing}
        onClose={() => setEditorOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
};

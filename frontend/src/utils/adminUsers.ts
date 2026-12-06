import { supabase } from '../components/supabaseClient';
import type { AdminUserRow, UpdateUserAccessInput } from '../types/rbac';

/**
 * Loads every user for the admin panel.
 * The admin_users_view database view already joins the profile, role and organization
 * and works out each user's effective expiration.
 */
export async function fetchAdminUsers(): Promise<AdminUserRow[]> {
  const { data, error } = await supabase
    .from('admin_users_view')
    .select(
      'id, email, full_name, role, organization_name, organization_expires_at, ' +
        'override_expires_at, effective_expires_at, created_at'
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load users: ${error.message}`);
  }

  return (data ?? []) as unknown as AdminUserRow[];
}

/**
 * Saves a user's role and expiration override.
 * `expiresAt` is only an override of the organization's date:
 * null means "use the organization's date" and
 * NEVER_EXPIRES means "never expires".
 * The user's name is only modified when `fullName` is provided.
 * TODO (Natalie): no caller passes `fullName` yet. This will need to be set at sign-up.
 */
export async function updateUserAccess({
  userId,
  role,
  expiresAt,
  fullName,
}: UpdateUserAccessInput): Promise<void> {
  const normalizedExpiresAt = role === 'free_user' ? null : expiresAt;

  const { error: entitlementError } = await supabase
    .from('user_entitlements')
    .upsert(
      {
        user_id: userId,
        role,
        expires_at: normalizedExpiresAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

  if (entitlementError) {
    throw new Error(`Failed to update entitlement: ${entitlementError.message}`);
  }

  if (fullName !== undefined) {
    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        full_name: fullName?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (profileError) {
      throw new Error(`Failed to update profile: ${profileError.message}`);
    }
  }
}

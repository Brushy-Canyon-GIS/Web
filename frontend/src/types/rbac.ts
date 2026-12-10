/**
 * The role stored in the database.
 * The admin panel shows each one differently depending on the view:
 *   free_user      The internal "no access" value which a user has before they
 *                  are given access and what an admin sets to revoke it.
 *                  "Revoke access" in the editor and "No access" in the Access column.
 *   paid_user      Everyone who signs up with an access code.
 *                  "Member" in the editor, "Active", or "Expired" in the Access column.
 *   administrator  "Administrator" in both.
 */
export type AppRole = 'free_user' | 'paid_user' | 'administrator';

/**
 * Postgres's infinity timestamp stored as a user's expiration override so
 * a user never expires, even if their organization's access code expires.
 * A NULL override means to use the organization's date.
 */
export const NEVER_EXPIRES = 'infinity';

/**
 * One row of the admin panel's user table.
 * Sourced from the admin_users_view database view, which also works out the effective expiration:
 *   effective_expires_at = override_expires_at, or else organization_expires_at
 * null = never expires.
 * Only paid users have an effective expiration.
 */
export interface AdminUserRow {
  id: string;
  email: string | null;
  full_name: string | null;
  role: AppRole;
  organization_name: string | null;
  // ISO timestamp
  organization_expires_at: string | null;
  // ISO timestamp, NEVER_EXPIRES, or null (inherit)
  override_expires_at: string | null;
  // ISO timestamp, NEVER_EXPIRES, or null (never)
  effective_expires_at: string | null;
  created_at: string;
}

export interface UpdateUserAccessInput {
  userId: string;
  role: AppRole;
  // The override: ISO timestamp, NEVER_EXPIRES, or null (inherit)
  expiresAt: string | null;
  // Leave undefined to keep the user's current name
  fullName?: string | null;
}

/**
 * An organization and its single access code.
 * People who sign up with the code become paid users until
 * `expires_at`, up to `max_users`.
 */
export interface Organization {
  id: string;
  name: string;
  // Stored without dashes; see formatAccessCode()
  access_code: string;
  max_users: number;
  // ISO timestamp
  expires_at: string;
  created_at: string;
  // How many users have signed up with the code
  user_count: number;
}

/** The fields an admin supplies when creating or editing an organization. */
export interface OrganizationInput {
  name: string;
  maxUsers: number;
  // ISO timestamp
  expiresAt: string;
}

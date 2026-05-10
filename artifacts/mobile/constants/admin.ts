/**
 * Admin configuration
 * Change ADMIN_EMAIL to your own Gmail address.
 * Only that email will gain access to the Admin Panel.
 * The first time you sign in with this email, an account is auto-created.
 * The default admin password is "mogusadmin2024" — change it after first login via Edit Profile.
 */
export const ADMIN_EMAIL = "mogusai.admin@gmail.com";
export const ADMIN_DEFAULT_PASSWORD = "mogusadmin2024";
export const ADMIN_NAME = "Mogus Admin";

/** Subscription pricing — keep in sync with settings.tsx */
export const PLAN_PRICES: Record<string, number> = {
  free: 0,
  pro: 9.99,
  creator: 19.99,
};

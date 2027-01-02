import { redirect } from "next/navigation";
import { getCurrentUser, requireUser } from "./auth";
import {
  ALL_ADMIN_SCOPES,
  normalizeAdminScopes,
  type AdminScope,
} from "./admin-scopes";

export type AuthenticatedUser = Awaited<ReturnType<typeof requireUser>>;

export function getEffectiveAdminScopes(
  user: Pick<AuthenticatedUser, "email" | "role" | "isActive" | "adminScopes">
): AdminScope[] {
  if (user.role !== "ADMIN" || !user.isActive) return [];
  if (user.email === "admin@hisabkhata.com") {
    return ALL_ADMIN_SCOPES;
  }
  const normalized = normalizeAdminScopes(user.adminScopes);
  return normalized.length > 0 ? normalized : ALL_ADMIN_SCOPES;
}

export function hasAdminScope(
  user: Pick<AuthenticatedUser, "email" | "role" | "isActive" | "adminScopes">,
  scope: AdminScope
): boolean {
  if (user.role !== "ADMIN" || !user.isActive) return false;
  return getEffectiveAdminScopes(user).includes(scope);
}

export async function requireAdmin(requiredScope?: AdminScope) {
  const user = await requireUser();
  if (user.role !== "ADMIN" || !user.isActive) {
    redirect("/");
  }
  if (requiredScope && !hasAdminScope(user, requiredScope)) {
    redirect("/admin");
  }
  return user;
}

export async function authorizeAdminAction(
  requiredScope: AdminScope
): Promise<
  | { ok: true; admin: AuthenticatedUser }
  | { ok: false; error: string }
> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "অননুমোদিত অ্যাক্সেস। অনুগ্রহ করে লগইন করুন।" };
  }
  if (user.role !== "ADMIN" || !user.isActive) {
    return { ok: false, error: "এই কাজের জন্য অ্যাডমিন অনুমতি প্রয়োজন।" };
  }
  if (!hasAdminScope(user, requiredScope)) {
    return {
      ok: false,
      error: `অনুমতি নেই (প্রয়োজনীয় স্কোপ: ${requiredScope})`,
    };
  }
  return { ok: true, admin: user };
}

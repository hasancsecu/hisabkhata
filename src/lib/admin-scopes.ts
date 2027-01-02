export const ADMIN_SCOPES = {
  USERS_READ: "users:read",
  USERS_WRITE: "users:write",
  USERS_PASSWORD: "users:password",
  USERS_EMAIL: "users:email",
  USERS_DATA: "users:data",
  USERS_DELETE: "users:delete",
  SYSTEM_READ: "system:read",
} as const;

export type AdminScope = (typeof ADMIN_SCOPES)[keyof typeof ADMIN_SCOPES];

export const ALL_ADMIN_SCOPES: AdminScope[] = [
  ADMIN_SCOPES.USERS_READ,
  ADMIN_SCOPES.USERS_WRITE,
  ADMIN_SCOPES.USERS_PASSWORD,
  ADMIN_SCOPES.USERS_EMAIL,
  ADMIN_SCOPES.USERS_DATA,
  ADMIN_SCOPES.USERS_DELETE,
  ADMIN_SCOPES.SYSTEM_READ,
];

export const ADMIN_SCOPE_META: Record<
  AdminScope,
  { label: string; description: string }
> = {
  [ADMIN_SCOPES.USERS_READ]: {
    label: "ব্যবহারকারী দেখা (users:read)",
    description: "সকল ব্যবহারকারীর প্রোফাইল ও হিসাবের সারাংশ দেখতে পারবেন",
  },
  [ADMIN_SCOPES.USERS_WRITE]: {
    label: "ব্যবহারকারী ব্যবস্থাপনা (users:write)",
    description: "নাম, রোল, স্ট্যাটাস (সক্রিয়/স্থগিত) ও অ্যাডমিন স্কোপ পরিবর্তন করতে পারবেন",
  },
  [ADMIN_SCOPES.USERS_PASSWORD]: {
    label: "পাসওয়ার্ড রিসেট (users:password)",
    description: "ব্যবহারকারীদের পাসওয়ার্ড পরিবর্তন বা রিসেট করতে পারবেন",
  },
  [ADMIN_SCOPES.USERS_EMAIL]: {
    label: "ইমেইল পাঠানো (users:email)",
    description: "ব্যবহারকারীদের ব্যক্তিগত বা গণ-ইমেইল পাঠাতে পারবেন",
  },
  [ADMIN_SCOPES.USERS_DATA]: {
    label: "ডেটা নিয়ন্ত্রণ (users:data)",
    description: "ব্যবহারকারীদের লেনদেন, বাকি/দেনা, বিনিয়োগ ও বাজেট রেকর্ড মুছতে পারবেন",
  },
  [ADMIN_SCOPES.USERS_DELETE]: {
    label: "অ্যাকাউন্ট মুছে ফেলা (users:delete)",
    description: "ব্যবহারকারীর অ্যাকাউন্ট স্থায়ীভাবে মুছে ফেলতে পারবেন",
  },
  [ADMIN_SCOPES.SYSTEM_READ]: {
    label: "সিস্টেম পরিসংখ্যান (system:read)",
    description: "সিস্টেমের সামগ্রিক পরিসংখ্যান ও রিপোর্ট দেখতে পারবেন",
  },
};

export function isValidAdminScope(value: string): value is AdminScope {
  return (ALL_ADMIN_SCOPES as string[]).includes(value);
}

export function normalizeAdminScopes(scopes: string[]): AdminScope[] {
  const unique = new Set<AdminScope>();
  for (const s of scopes) {
    if (isValidAdminScope(s)) {
      unique.add(s);
    }
  }
  return Array.from(unique);
}

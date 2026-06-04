export const ROLE_CONFIGS = [
  {
    key: "FARMER",
    slug: "farmer",
    label: "Farmer",
    dashboardPath: "/products/my",
    registerAllowed: true,
  },
  {
    key: "DISTRIBUTOR",
    slug: "distributor",
    label: "Distributor",
    dashboardPath: "/dashboard/distributor",
    registerAllowed: true,
  },
  {
    key: "RETAILER",
    slug: "retailer",
    label: "Retailer",
    dashboardPath: "/dashboard/retailer",
    registerAllowed: true,
  },
  {
    key: "CONSUMER",
    slug: "consumer",
    label: "Consumer",
    dashboardPath: "/dashboard/consumer",
    registerAllowed: true,
  },
  {
    key: "ADMIN",
    slug: "admin",
    label: "Admin",
    dashboardPath: "/admin/overview",
    registerAllowed: false,
  },
];

export const LOGIN_ROLES = ROLE_CONFIGS;
export const REGISTER_ROLES = ROLE_CONFIGS.filter((role) => role.registerAllowed);

export const ROLE_LABELS = Object.fromEntries(
  REGISTER_ROLES.map((role) => [role.key, role.label]),
);

export function normalizeRole(value) {
  if (!value) return "";

  const roleValue =
    typeof value === "object"
      ? value.name ?? value.authority ?? value.role ?? value.value ?? ""
      : value;

  const normalizedValue = String(roleValue).trim().toUpperCase();
  return normalizedValue.startsWith("ROLE_")
    ? normalizedValue.slice(5)
    : normalizedValue;
}

export function normalizeRoleSlug(value) {
  return String(value ?? "").trim().toLowerCase();
}

export function getRoleConfig(value) {
  const normalizedRole = normalizeRole(value);
  const normalizedSlug = normalizeRoleSlug(value);

  return ROLE_CONFIGS.find(
    (role) => role.key === normalizedRole || role.slug === normalizedSlug,
  );
}

export function extractUserRoles(payload) {
  const candidates = [
    payload?.roles,
    payload?.user?.roles,
    payload?.data?.roles,
  ].find(Array.isArray);

  const normalized = Array.isArray(candidates)
    ? candidates.map((role) => normalizeRole(role)).filter(Boolean)
    : [];

  if (normalized.length > 0) {
    return [...new Set(normalized)];
  }

  const singleRole = extractUserRole(payload);
  return singleRole ? [singleRole] : [];
}

export function extractUserRole(payload) {
  const possibleRole =
    payload?.activeRole ??
    payload?.role ??
    payload?.user?.role ??
    payload?.data?.role ??
    payload?.roles?.[0] ??
    payload?.user?.roles?.[0];

  return normalizeRole(possibleRole);
}

export function getDashboardPath(role) {
  return getRoleConfig(role)?.dashboardPath ?? "/dashboard";
}

export function getRoleLoginPath(role) {
  const config = getRoleConfig(role);
  return config ? `/login/${config.slug}` : "/login";
}

export function getRoleRegisterPath(role) {
  const config = getRoleConfig(role);
  return config?.registerAllowed ? `/register/${config.slug}` : "/register";
}

export function persistUserSession(payload, activeRole) {
  const resolvedRole = normalizeRole(activeRole) || extractUserRole(payload);
  const nextPayload = {
    ...payload,
    activeRole: resolvedRole,
    roles: extractUserRoles(payload),
  };

  localStorage.setItem("user", JSON.stringify(nextPayload));
  notifyAuthChange();
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user") ?? "null");
  } catch {
    return null;
  }
}

export function getStoredToken() {
  const storedUser = getStoredUser();
  return storedUser?.token ?? null;
}

export function decodeJwtPayload(token) {
  if (!token) return null;

  try {
    const [, payload] = token.split(".");
    if (!payload) return null;

    const normalizedPayload = payload.replace(/-/g, "+").replace(/_/g, "/");
    const paddedPayload = normalizedPayload.padEnd(
      normalizedPayload.length + ((4 - (normalizedPayload.length % 4)) % 4),
      "=",
    );

    return JSON.parse(window.atob(paddedPayload));
  } catch {
    return null;
  }
}

export function getTokenExpiryMs(token) {
  const payload = decodeJwtPayload(token);
  return payload?.exp ? payload.exp * 1000 : null;
}

export function isTokenExpired(token, now = Date.now()) {
  const expiryMs = getTokenExpiryMs(token);
  return Boolean(expiryMs && expiryMs <= now);
}

export function clearUserSession() {
  localStorage.removeItem("user");
  notifyAuthChange();
}

export function notifyAuthChange() {
  window.dispatchEvent(new Event("farmchainx-auth-change"));
}

// src/shared/utils/tenant.ts

export const getTenantSlug = (): string | null => {
  // 1. Safe guard for Server-Side Rendering (SSR)
  if (typeof window === 'undefined') return null;

  const host = window.location.hostname;
  const origin = window.location.origin;
  const envOrigin = import.meta.env.VITE_BASE_URL; // e.g., "https://nmart.com"

  // 2. If we are on the main base domain, there is no tenant
  if (origin === envOrigin) return null;

  const parts = host.split(".");

  // 3. Handle standard 'www' stripping
  if (parts[0] === "www") return null;

  // 4. Return the subdomain if it exists
  return parts.length > 1 ? parts[0] : null;
};
import "server-only";
import { serverEnv } from "../../env-server";
import type { HogQLValues } from "./hogql";

// These names are stored on past events. They do not need to resolve in DNS.
const legacyHosts = new Map([
  ["guardiaodacultura.institutobolder.com.br", "guardiaodacultura.42.rio"],
  [
    "development-guardiaodacultura.institutobolder.com.br",
    "development-guardiaodacultura.42.rio",
  ],
]);

/**
 * Staging and production share one PostHog project, so every dashboard
 * query must be narrowed to the current deployment's own events.
 *
 * - Deployed (AUTH_URL set): `properties.$host`, posthog-js's own hostname
 *   property, present on every client event. The host is the reliable
 *   discriminator: events from before NEXT_PUBLIC_ENV was baked per
 *   environment all say environment "production" — staging's included —
 *   so filtering by host keeps staging's history on staging and old
 *   staging plays out of production, without depending on that tag.
 * - Local (no AUTH_URL): `properties.environment`, since the host there is
 *   just localhost.
 *
 * Bind both names in one query so distinct counts span the migration.
 */
export function environmentPredicate(): string {
  const host = currentHost();
  if (!host) return "properties.environment = {environment}";
  return legacyHosts.has(host)
    ? "properties.$host IN ({host}, {legacy_host})"
    : "properties.$host = {host}";
}

export function environmentValues(): HogQLValues {
  const host = currentHost();
  if (!host) return { environment: serverEnv.client.env };
  const legacy = legacyHosts.get(host);
  return legacy ? { host, legacy_host: legacy } : { host };
}

function currentHost(): string | undefined {
  const authUrl = serverEnv.server.authUrl;
  return authUrl ? new URL(authUrl).host : undefined;
}

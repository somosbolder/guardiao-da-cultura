/**
 * @jest-environment node
 */
jest.mock("server-only", () => ({}));

const mockEnv: { client: { env: string }; server: { authUrl?: string } } = {
  client: { env: "development" },
  server: {},
};
jest.mock("../../env-server", () => ({
  serverEnv: {
    get client() {
      return mockEnv.client;
    },
    get server() {
      return mockEnv.server;
    },
  },
}));

import { environmentPredicate, environmentValues } from "./environmentScope";

describe("environmentScope", () => {
  beforeEach(() => {
    mockEnv.client.env = "development";
    delete mockEnv.server.authUrl;
  });

  it("filters by environment when AUTH_URL is unset (local dev)", () => {
    expect(environmentPredicate()).toBe(
      "properties.environment = {environment}",
    );
    expect(environmentValues()).toEqual({ environment: "development" });
  });

  it("keeps unrelated deployments scoped to their exact host", () => {
    mockEnv.server.authUrl = "https://preview.institutobolder.com.br";
    expect(environmentPredicate()).toBe("properties.$host = {host}");
    expect(environmentValues()).toEqual({
      host: "preview.institutobolder.com.br",
    });
  });

  it("includes only the staging host and its history", () => {
    mockEnv.client.env = "staging";
    mockEnv.server.authUrl =
      "https://development-guardiaodacultura.institutobolder.com.br";

    expect(environmentPredicate()).toBe(
      "properties.$host IN ({host}, {legacy_host})",
    );
    expect(environmentValues()).toEqual({
      legacy_host: "development-guardiaodacultura.42.rio",
      host: "development-guardiaodacultura.institutobolder.com.br",
    });
  });

  it("does not depend on the environment tag once deployed (old staging events say production)", () => {
    mockEnv.client.env = "production";
    mockEnv.server.authUrl = "https://guardiaodacultura.institutobolder.com.br";

    expect(environmentPredicate()).toBe(
      "properties.$host IN ({host}, {legacy_host})",
    );
    expect(environmentValues()).toEqual({
      legacy_host: "guardiaodacultura.42.rio",
      host: "guardiaodacultura.institutobolder.com.br",
    });
  });

  it("never string-interpolates the values into the predicate", () => {
    mockEnv.server.authUrl = "https://guardiaodacultura.institutobolder.com.br";

    expect(environmentPredicate()).not.toContain("guardiaodacultura");
  });
});

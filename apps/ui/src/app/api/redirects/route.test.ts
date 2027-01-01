import { beforeEach, describe, expect, it, vi } from "vitest"

const { fetchRedirectsMock, getEnvVarMock } = vi.hoisted(() => ({
  getEnvVarMock: vi.fn(),
  fetchRedirectsMock: vi.fn(),
}))

vi.mock("@/lib/strapi-api/content/server", () => ({
  fetchRedirects: fetchRedirectsMock,
}))

vi.mock("@/lib/env-vars", () => ({ getEnvVar: getEnvVarMock }))

import { GET } from "./route"

const request = (token?: string) =>
  new Request("https://www.test/api/redirects", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })

describe("GET /api/redirects", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getEnvVarMock.mockReturnValue("secret")
  })

  it.each([undefined, "wrong"])("refuses the token %s", async (token) => {
    const response = await GET(request(token))

    expect(response.status).toBe(401)
    expect(fetchRedirectsMock).not.toHaveBeenCalled()
  })

  it("refuses everyone when no secret is configured", async () => {
    getEnvVarMock.mockReturnValue(undefined)

    expect((await GET(request("secret"))).status).toBe(401)
  })

  it("lists only where each redirect goes from and to", async () => {
    fetchRedirectsMock.mockResolvedValue([
      { id: 1, source: "/uk/old", destination: "/uk/new", createdAt: "x" },
    ])

    const response = await GET(request("secret"))

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual([
      { source: "/uk/old", destination: "/uk/new" },
    ])
  })

  it("answers 503, not an empty list, when Strapi cannot be read", async () => {
    fetchRedirectsMock.mockRejectedValue(new Error("Strapi unavailable"))

    const response = await GET(request("secret"))

    expect(response.status).toBe(503)
    expect(response.headers.get("cache-control")).toBe("no-store")
  })
})

import { NextRequest, NextResponse } from "next/server"
import { describe, expect, it, vi } from "vitest"

import { dynamicRewrite } from "./dynamicRewrite"

vi.mock("@/lib/navigation", () => ({
  routing: {
    locales: ["uk"],
    defaultLocale: "uk",
  },
}))

const intlProxy = () => NextResponse.next()

/** Where the request was rewritten to, or null when it was left alone. */
function rewrittenTo(url: string) {
  const response = dynamicRewrite(new NextRequest(url), intlProxy)
  const target = response?.headers.get("x-middleware-rewrite")
  if (!target) {
    return null
  }

  const { pathname, search } = new URL(target)

  return pathname + search
}

describe("dynamicRewrite", () => {
  it("sends a nested page with search params to the dynamic route", () => {
    // An ad click: Google appends gclid and friends to the landing page.
    expect(
      rewrittenTo("https://example.com/poslugy/terapiia?gclid=abc&gad_source=1")
    ).toBe("/uk/dynamic/poslugy/terapiia?gclid=abc&gad_source=1")
  })

  it("keeps every segment of a deeper page", () => {
    expect(
      rewrittenTo(
        "https://example.com/poslugy/terapiia/likuvannia-kariiesu?utm_source=x"
      )
    ).toBe("/uk/dynamic/poslugy/terapiia/likuvannia-kariiesu?utm_source=x")
  })

  it("rewrites a top-level page and the homepage", () => {
    expect(rewrittenTo("https://example.com/tsiny?x=1")).toBe(
      "/uk/dynamic/tsiny?x=1"
    )
    expect(rewrittenTo("https://example.com/?x=1")).toBe("/uk/dynamic?x=1")
  })

  it("keeps an explicit locale prefix in place", () => {
    expect(rewrittenTo("https://example.com/uk/poslugy/terapiia?x=1")).toBe(
      "/uk/dynamic/poslugy/terapiia?x=1"
    )
  })

  it("leaves requests without search params alone", () => {
    expect(rewrittenTo("https://example.com/poslugy/terapiia")).toBeNull()
  })
})

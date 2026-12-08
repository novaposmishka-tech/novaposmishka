import { describe, expect, it } from "vitest"

import { isPhoneNumber, keepPhoneCharacters } from "./phone"

describe("isPhoneNumber", () => {
  it.each([
    "0937620500",
    "093 762 05 00",
    "093-762-05-00",
    "(093) 762-05-00",
    "+380937620500",
    "+38 (093) 762-05-00",
    "+380 93 762 05 00",
    "93 762 05 00",
    "  +380937620500  ",
    "+1 (415) 555-0132",
    "+44 20 7946 0958",
  ])("takes %s", (value) => {
    expect(isPhoneNumber(value)).toBe(true)
  })

  it.each([
    ["too few digits", "12345678"],
    ["too many digits", "+3809376205001234"],
    ["a letter", "093762050o"],
    ["a plus inside", "093+7620500"],
    ["two pluses", "++380937620500"],
    ["a dot", "093.762.05.00"],
    ["nothing but marks", "+() -"],
    ["nothing", ""],
    [
      "more than the route takes",
      "+38 ( 093 ) 762 - 05 - 00      " + "-".repeat(10),
    ],
  ])("refuses %s", (_case, value) => {
    expect(isPhoneNumber(value)).toBe(false)
  })
})

describe("keepPhoneCharacters", () => {
  it("keeps what a number is written with and drops the rest", () => {
    expect(keepPhoneCharacters("+38 (093) 762-05-00")).toBe(
      "+38 (093) 762-05-00"
    )
    expect(keepPhoneCharacters("тел.: 093/762.05.00 ab")).toBe(" 0937620500 ")
  })
})

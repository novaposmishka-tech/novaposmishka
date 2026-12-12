import { describe, expect, it } from "vitest"

import { pickedPage } from "../src/documentMiddlewares/doctorPage"

describe("pickedPage", () => {
  it("reads a documentId and a row id as they are", () => {
    expect(pickedPage("page-1")).toEqual({ documentId: "page-1" })
    expect(pickedPage(42)).toEqual({ id: 42 })
    expect(pickedPage("42")).toEqual({ id: 42 })
  })

  it("reads an object by its documentId or its id", () => {
    expect(pickedPage({ documentId: "page-1" })).toEqual({
      documentId: "page-1",
    })
    expect(pickedPage({ id: 42 })).toEqual({ id: 42 })
  })

  it("keeps the last of a connect, as a one-to-one does", () => {
    expect(
      pickedPage({
        connect: [{ documentId: "page-1" }, { id: 42 }],
        disconnect: [],
      })
    ).toEqual({ id: 42 })
    expect(pickedPage({ connect: [5] })).toEqual({ id: 5 })
  })

  it("applies a set over a connect", () => {
    expect(
      pickedPage({ connect: ["page-1"], set: [{ documentId: "page-2" }] })
    ).toEqual({ documentId: "page-2" })
  })

  it("keeps the last of a list", () => {
    expect(pickedPage(["page-1", { id: 7 }])).toEqual({ id: 7 })
  })

  it("picks nothing from an empty value or a disconnect", () => {
    expect(pickedPage(null)).toBeNull()
    expect(pickedPage(undefined)).toBeNull()
    expect(pickedPage("")).toBeNull()
    expect(pickedPage([])).toBeNull()
    expect(pickedPage({ set: [] })).toBeNull()
    expect(pickedPage({ disconnect: [{ documentId: "page-1" }] })).toBeNull()
  })
})

import { describe, expect, it } from "vitest"

import { type DoctorTeamEntry, pageDoctors, type TeamDoctor } from "./doctors"

const doctor = (name: string) => ({ id: name.length, name }) as TeamDoctor

const teams: DoctorTeamEntry[] = [
  {
    page: { documentId: "terapiia" },
    doctors: [doctor("Каменчук"), doctor("Бучинська")],
    subdirections: [
      { page: { documentId: "karies" }, doctors: [] },
      {
        page: { documentId: "vidbiliuvannia" },
        doctors: [doctor("Бучинська")],
      },
    ],
  },
  { page: { documentId: "khirurhiia" }, doctors: [doctor("Замятін")] },
]

const names = (pageId: string | null) =>
  pageDoctors(teams, pageId).map((entry) => entry.name)

describe("pageDoctors", () => {
  it("gives a direction's page the direction's dentists", () => {
    expect(names("khirurhiia")).toEqual(["Замятін"])
  })

  it("gives a procedure its own dentists where it has any", () => {
    expect(names("vidbiliuvannia")).toEqual(["Бучинська"])
  })

  it("falls back on the direction's for a procedure with none", () => {
    expect(names("karies")).toEqual(["Каменчук", "Бучинська"])
  })

  it("gives any other page none", () => {
    expect(names("kontakty")).toEqual([])
    expect(names(null)).toEqual([])
  })
})

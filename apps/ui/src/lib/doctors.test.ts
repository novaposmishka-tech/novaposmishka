import { describe, expect, it } from "vitest"

import {
  type DoctorTeamEntry,
  doctorServices,
  nameLines,
  otherDoctors,
  type PageDoctor,
  pageDoctors,
  type TeamDoctor,
} from "./doctors"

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

const icon = (name: string) => ({ media: { url: `/${name}.svg` } }) as never

const procedure = (name: string, withPage = true) => ({
  documentId: name,
  name,
  description: `${name} — опис`,
  page: withPage ? { fullPath: `/poslugy/${name}` } : null,
})

describe("doctorServices", () => {
  const directions: PageDoctor["directions"] = [
    {
      documentId: "terapiia",
      name: "Терапія",
      icon: icon("terapiia"),
      subdirections: [
        procedure("karies"),
        procedure("bez-storinky", false),
        procedure("kanaly"),
      ],
    },
    {
      documentId: "parodontolohiia",
      name: "Пародонтологія",
      icon: icon("parodontolohiia"),
      subdirections: [procedure("chystka"), procedure("kiuretazh")],
    },
  ]

  it("takes the directions' procedures in turn, a few of each", () => {
    expect(
      doctorServices({ directions }).map((service) => service.name)
    ).toEqual(["karies", "chystka", "kanaly"])
  })

  it("leaves out a procedure without a page and draws its direction's icon", () => {
    const [first] = doctorServices({ directions })

    expect(first).toMatchObject({
      href: "/poslugy/karies",
      image: { media: { url: "/terapiia.svg" } },
    })
  })

  it("prefers the procedures linked to the doctor", () => {
    expect(
      doctorServices({
        directions,
        subdirections: [{ ...procedure("implanty"), direction: null }],
      }).map((service) => service.name)
    ).toEqual(["implanty"])
  })

  it("never falls back to the directions for a doctor with procedures", () => {
    expect(
      doctorServices({
        directions,
        subdirections: [{ ...procedure("implanty", false), direction: null }],
      })
    ).toEqual([])
  })

  it("lists nothing for a doctor with no directions", () => {
    expect(doctorServices({})).toEqual([])
  })
})

describe("nameLines", () => {
  it("puts the patronymic on a line of its own", () => {
    expect(nameLines("Шевчук Сергій Миколайович")).toEqual([
      "Шевчук Сергій",
      "Миколайович",
    ])
  })

  it("keeps a shorter name on one line", () => {
    expect(nameLines(" Шевчук  Сергій ")).toEqual(["Шевчук Сергій"])
  })
})

const withPage = (name: string) =>
  ({
    id: name.length,
    name,
    page: { documentId: `${name}-page` },
  }) as TeamDoctor
const team = [withPage("shevchuk"), withPage("kamenchuk"), withPage("zamiatin")]

describe("otherDoctors", () => {
  it("lists the rest of the team on a doctor's page", () => {
    expect(otherDoctors(team, "kamenchuk-page").map((d) => d.name)).toEqual([
      "shevchuk",
      "zamiatin",
    ])
  })

  it("lists nobody on any other page", () => {
    expect(otherDoctors(team, "terapiia-page")).toEqual([])
    expect(otherDoctors(team, null)).toEqual([])
  })
})

import type { Data } from "@repo/strapi-types"

import StrapiPriceList from "@/components/page-builder/components/sections/StrapiPriceList"
import { pickedTables, type PriceEntry } from "@/lib/prices"

const data = {
  id: 1,
  __component: "sections.price-list",
  title: "Ціни на терапевтичні послуги",
} as unknown as Data.Component<"sections.price-list">

const category = (documentId: string, name: string) => ({ documentId, name })
const EXAMS = category("exams", "Обстеження")
const ANAESTHESIA = category("anaesthesia", "Анестезія")

/** The lines a block would pick, each with its category. */
const prices: PriceEntry[] = [
  {
    documentId: "1",
    name: "Розгорнута консультація",
    amount: 700,
    category: EXAMS,
  },
  { documentId: "2", name: "Консультація", amount: 500, category: EXAMS },
  {
    documentId: "3",
    name: "Прицільна рентгенографія",
    amount: 200,
    category: EXAMS,
  },
  {
    documentId: "4",
    name: "Навігаційний шаблон",
    amount: 8000,
    amountTo: 12_000,
    category: EXAMS,
  },
  {
    documentId: "5",
    name: "Анестезія аплікаційна",
    amount: 100,
    category: ANAESTHESIA,
  },
  {
    documentId: "6",
    name: "Анестезія інфільтраційна",
    amount: 250,
    category: ANAESTHESIA,
  },
]

export default function MockedStrapiPriceList() {
  return <StrapiPriceList component={data} tables={pickedTables(prices)} />
}

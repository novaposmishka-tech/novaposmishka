import type { PopulateOverrideEntries } from "@notum-cz/strapi-plugin-smart-populate/types"
import type { Modules, UID } from "@strapi/strapi"

type ComponentPopulateMap = {
  [TComponentUID in UID.Component]: Required<
    Modules.Documents.Params.Pick<TComponentUID, "populate:object">
  >["populate"]
}

// Relations are populated one level deep by default, which would bring a
// doctor without the images and training they are rendered with.
const DOCTOR_IMAGE = { populate: { media: true } }

/** A doctor as a treatment stage is signed with them. */
const doctorSignature = {
  fields: ["name", "shortName", "specialty"],
  populate: { photo: DOCTOR_IMAGE, avatar: DOCTOR_IMAGE },
} satisfies ComponentPopulateMap["shared.case-stage"]["doctor"]

const populateOverrides = [
  {
    componentUid: "utilities.link",
    mergeWithGeneratedPopulate: true,
    overridePopulate: {
      page: {
        fields: ["fullPath"],
      },
    },
  },
  {
    componentUid: "sections.doctors",
    mergeWithGeneratedPopulate: true,
    overridePopulate: {
      // The page too, which the doctor's card links to, with its robots:
      // only a page open to search is linked.
      doctors: {
        fields: ["name", "specialty"],
        populate: {
          photo: DOCTOR_IMAGE,
          credentials: true,
          page: {
            fields: ["fullPath"],
            populate: { seo: { fields: ["metaRobots"] } },
          },
        },
      },
    },
  },
  {
    // The set is a relation, populated one level deep by default — without
    // the cards it holds.
    componentUid: "sections.advantages",
    mergeWithGeneratedPopulate: true,
    overridePopulate: {
      set: { fields: ["name", "title"], populate: { items: true } },
    },
  },
  {
    // The prices a procedure's table picks, each with the category whose
    // heading it is shown under.
    componentUid: "sections.price-list",
    mergeWithGeneratedPopulate: true,
    overridePopulate: {
      prices: {
        fields: ["name", "amount", "amountTo", "order"],
        populate: { category: { fields: ["name", "order"] } },
      },
    },
  },
  {
    // The price the device hero's note quotes, from the list.
    componentUid: "sections.device-hero",
    mergeWithGeneratedPopulate: true,
    overridePopulate: { price: { fields: ["amount", "amountTo"] } },
  },
  {
    // The study a scan tab recommends, as its card names and prices it.
    componentUid: "shared.scan-tab",
    mergeWithGeneratedPopulate: true,
    overridePopulate: { price: { fields: ["name", "amount", "amountTo"] } },
  },
  {
    // The study a price card shows, by its name and price in the list.
    componentUid: "shared.price-card",
    mergeWithGeneratedPopulate: true,
    overridePopulate: { price: { fields: ["name", "amount", "amountTo"] } },
  },
  {
    componentUid: "shared.case-stage",
    mergeWithGeneratedPopulate: true,
    overridePopulate: { doctor: doctorSignature },
  },
] satisfies PopulateOverrideEntries<ComponentPopulateMap>

export function smartPopulateConfig() {
  return {
    enabled: true,
    config: {
      populateOverrides,
    },
  }
}

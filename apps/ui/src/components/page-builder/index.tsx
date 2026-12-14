import type { UID } from "@repo/strapi-types"

import StrapiContactForm from "@/components/page-builder/components/forms/StrapiContactForm"
import StrapiNewsletterForm from "@/components/page-builder/components/forms/StrapiNewsletterForm"
import StrapiAdvantages from "@/components/page-builder/components/sections/StrapiAdvantages"
import StrapiAnimatedLogoRow from "@/components/page-builder/components/sections/StrapiAnimatedLogoRow"
import StrapiCarousel from "@/components/page-builder/components/sections/StrapiCarousel"
import StrapiCaseStudy from "@/components/page-builder/components/sections/StrapiCaseStudy"
import StrapiComparison from "@/components/page-builder/components/sections/StrapiComparison"
import StrapiContacts from "@/components/page-builder/components/sections/StrapiContacts"
import StrapiCTABanner from "@/components/page-builder/components/sections/StrapiCTABanner"
import StrapiDeviceFeatures from "@/components/page-builder/components/sections/StrapiDeviceFeatures"
import StrapiDeviceHero from "@/components/page-builder/components/sections/StrapiDeviceHero"
import StrapiDoctorAbout from "@/components/page-builder/components/sections/StrapiDoctorAbout"
import StrapiDoctorHero from "@/components/page-builder/components/sections/StrapiDoctorHero"
import StrapiDoctors from "@/components/page-builder/components/sections/StrapiDoctors"
import StrapiDoseComparison from "@/components/page-builder/components/sections/StrapiDoseComparison"
import StrapiFaq from "@/components/page-builder/components/sections/StrapiFaq"
import { StrapiFeaturesList } from "@/components/page-builder/components/sections/StrapiFeaturesList"
import { StrapiStatistics } from "@/components/page-builder/components/sections/StrapiFigures"
import StrapiGallery from "@/components/page-builder/components/sections/StrapiGallery"
import StrapiHeadingWithCTAButton from "@/components/page-builder/components/sections/StrapiHeadingWithCTAButton"
import StrapiHero from "@/components/page-builder/components/sections/StrapiHero"
import StrapiImageWithCTAButton from "@/components/page-builder/components/sections/StrapiImageWithCTAButton"
import StrapiMap from "@/components/page-builder/components/sections/StrapiMap"
import StrapiPriceCards from "@/components/page-builder/components/sections/StrapiPriceCards"
import StrapiPriceCatalog from "@/components/page-builder/components/sections/StrapiPriceCatalog"
import StrapiPriceList from "@/components/page-builder/components/sections/StrapiPriceList"
import StrapiResults from "@/components/page-builder/components/sections/StrapiResults"
import StrapiScanCounter from "@/components/page-builder/components/sections/StrapiScanCounter"
import StrapiScanGuide from "@/components/page-builder/components/sections/StrapiScanGuide"
import StrapiServiceExplorer from "@/components/page-builder/components/sections/StrapiServiceExplorer"
import StrapiServices from "@/components/page-builder/components/sections/StrapiServices"
import StrapiSteps from "@/components/page-builder/components/sections/StrapiSteps"
import StrapiSubservices from "@/components/page-builder/components/sections/StrapiSubservices"
import StrapiSymptoms from "@/components/page-builder/components/sections/StrapiSymptoms"
import StrapiTestimonials from "@/components/page-builder/components/sections/StrapiTestimonials"
import StrapiTimeline from "@/components/page-builder/components/sections/StrapiTimeline"
import StrapiVideoReviews from "@/components/page-builder/components/sections/StrapiVideoReviews"
import StrapiWhyUs from "@/components/page-builder/components/sections/StrapiWhyUs"
import StrapiCkEditorContent from "@/components/page-builder/components/utilities/StrapiCkEditorContent"
import StrapiTipTapEditorContent from "@/components/page-builder/components/utilities/StrapiTipTapEditorContent"

/**
 * Mapping of Strapi Component UID to React Component
 *
 * Consider improving dynamic/lazy loading of these components to reduce bundle size.
 */
export const PageContentComponents: Partial<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- generic component map requires any for varying prop types
  Record<UID.Component, React.ComponentType<any>>
> = {
  // elements, seo-utilities, utilities
  // They are usually rendered or used deep inside other components or handlers
  // Add them here if they can be used on Page content level
  "utilities.ck-editor-content": StrapiCkEditorContent,
  "utilities.ck-editor-text": StrapiCkEditorContent,
  "utilities.tip-tap-rich-text": StrapiTipTapEditorContent,

  // Sections
  "sections.animated-logo-row": StrapiAnimatedLogoRow,
  "sections.faq": StrapiFaq,
  "sections.carousel": StrapiCarousel,
  "sections.case-study": StrapiCaseStudy,
  "sections.heading-with-cta-button": StrapiHeadingWithCTAButton,
  "sections.hero": StrapiHero,
  "sections.image-with-cta-button": StrapiImageWithCTAButton,
  "sections.statistics": StrapiStatistics,
  "sections.features-list": StrapiFeaturesList,
  "sections.cta-banner": StrapiCTABanner,
  "sections.contacts": StrapiContacts,
  "sections.comparison": StrapiComparison,
  "sections.device-features": StrapiDeviceFeatures,
  "sections.device-hero": StrapiDeviceHero,
  "sections.dose-comparison": StrapiDoseComparison,
  "sections.gallery": StrapiGallery,
  "sections.price-cards": StrapiPriceCards,
  "sections.scan-counter": StrapiScanCounter,
  "sections.scan-guide": StrapiScanGuide,
  "sections.timeline": StrapiTimeline,
  "sections.doctor-about": StrapiDoctorAbout,
  "sections.doctor-hero": StrapiDoctorHero,
  "sections.doctors": StrapiDoctors,
  "sections.results": StrapiResults,
  "sections.map": StrapiMap,
  "sections.price-list": StrapiPriceList,
  "sections.price-catalog": StrapiPriceCatalog,
  "sections.video-reviews": StrapiVideoReviews,
  "sections.services": StrapiServices,
  "sections.service-explorer": StrapiServiceExplorer,
  "sections.subservices": StrapiSubservices,
  "sections.symptoms": StrapiSymptoms,
  "sections.steps": StrapiSteps,
  "sections.advantages": StrapiAdvantages,
  "sections.testimonials": StrapiTestimonials,
  "sections.why-us": StrapiWhyUs,

  // Forms
  "forms.contact-form": StrapiContactForm,
  "forms.newsletter-form": StrapiNewsletterForm,

  // Add more components here
}

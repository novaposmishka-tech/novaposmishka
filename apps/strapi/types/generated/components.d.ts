import type { Schema, Struct } from "@strapi/strapi"

export interface ElementsFooterItem extends Struct.ComponentSchema {
  collectionName: "components_elements_footer_items"
  info: {
    description: ""
    displayName: "FooterItem"
  }
  attributes: {
    links: Schema.Attribute.Component<"utilities.link", true>
    title: Schema.Attribute.String & Schema.Attribute.Required
  }
}

export interface FormsContactForm extends Struct.ComponentSchema {
  collectionName: "components_forms_contact_forms"
  info: {
    displayName: "ContactForm"
  }
  attributes: {
    description: Schema.Attribute.Text
    gdpr: Schema.Attribute.Component<"utilities.link", false>
    title: Schema.Attribute.String
  }
}

export interface FormsLeadForm extends Struct.ComponentSchema {
  collectionName: "components_forms_lead_forms"
  info: {
    description: ""
    displayName: "LeadForm"
    icon: "phone"
  }
  attributes: {
    description: Schema.Attribute.Text
    gdpr: Schema.Attribute.Component<"utilities.link", false>
    title: Schema.Attribute.String
  }
}

export interface FormsNewsletterForm extends Struct.ComponentSchema {
  collectionName: "components_forms_newsletter_forms"
  info: {
    displayName: "Newsletter"
  }
  attributes: {
    description: Schema.Attribute.Text
    gdpr: Schema.Attribute.Component<"utilities.link", false>
    title: Schema.Attribute.String
  }
}

export interface LayoutNavbarItem extends Struct.ComponentSchema {
  collectionName: "components_layout_navbar_items"
  info: {
    displayName: "NavbarItem"
  }
  attributes: {
    categoryItems: Schema.Attribute.Component<"utilities.link", true>
    isCategoryLink: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>
    label: Schema.Attribute.String
    link: Schema.Attribute.Component<"utilities.link", false>
  }
}

export interface SectionsAnimatedLogoRow extends Struct.ComponentSchema {
  collectionName: "components_sections_animated_logo_rows"
  info: {
    description: ""
    displayName: "AnimatedLogoRow"
  }
  attributes: {
    logos: Schema.Attribute.Component<"utilities.basic-image", true>
    title: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "defaultCkEditor"
        }
      >
  }
}

export interface SectionsCaseStudy extends Struct.ComponentSchema {
  collectionName: "components_sections_case_studies"
  info: {
    description: "One patient treatment told end to end."
    displayName: "CaseStudy"
    icon: "stack"
  }
  attributes: {
    after: Schema.Attribute.Component<"utilities.basic-image", false>
    before: Schema.Attribute.Component<"utilities.basic-image", false>
    patient: Schema.Attribute.String
    quote: Schema.Attribute.Text
    stages: Schema.Attribute.Component<"shared.case-stage", true>
    tags: Schema.Attribute.Component<"utilities.text", true>
    title: Schema.Attribute.String & Schema.Attribute.Required
    videoLabel: Schema.Attribute.String
    videoPoster: Schema.Attribute.Component<"utilities.basic-image", false>
    videoUrl: Schema.Attribute.String
  }
}

export interface SectionsCarousel extends Struct.ComponentSchema {
  collectionName: "components_sections_carousels"
  info: {
    description: ""
    displayName: "Carousel"
  }
  attributes: {
    images: Schema.Attribute.Component<"utilities.image-with-link", true>
    radius: Schema.Attribute.Enumeration<["sm", "md", "lg", "xl", "full"]>
    title: Schema.Attribute.String
  }
}

export interface SectionsCtaBanner extends Struct.ComponentSchema {
  collectionName: "components_sections_cta_banners"
  info: {
    displayName: "CTABanner"
  }
  attributes: {
    description: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "defaultCkEditor"
        }
      >
    features: Schema.Attribute.Component<
      "shared.image-with-title-and-description",
      true
    >
    links: Schema.Attribute.Component<"utilities.link", true>
    title: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "defaultCkEditor"
        }
      >
  }
}

export interface SectionsContacts extends Struct.ComponentSchema {
  collectionName: "components_sections_contacts"
  info: {
    description: ""
    displayName: "Contacts"
    icon: "phone"
  }
  attributes: {
    display: Schema.Attribute.Enumeration<["card", "list"]> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<"card">
    image: Schema.Attribute.Component<"utilities.basic-image", false>
    items: Schema.Attribute.Component<"shared.contact-item", true>
    title: Schema.Attribute.String
  }
}

export interface SharedCaseStage extends Struct.ComponentSchema {
  collectionName: "components_shared_case_stages"
  info: {
    description: "One numbered step of a treatment, with its photographs."
    displayName: "CaseStage"
    icon: "bulletList"
  }
  attributes: {
    bullets: Schema.Attribute.Component<"utilities.text", true>
    doctor: Schema.Attribute.Relation<"oneToOne", "api::doctor.doctor">
    images: Schema.Attribute.Component<"utilities.basic-image", true>
    intro: Schema.Attribute.Text
    note: Schema.Attribute.Text
    pairs: Schema.Attribute.Component<"shared.photo-pair", true>
    title: Schema.Attribute.String & Schema.Attribute.Required
  }
}

export interface SharedContactItem extends Struct.ComponentSchema {
  collectionName: "components_shared_contact_items"
  info: {
    description: ""
    displayName: "ContactItem"
    icon: "phone"
  }
  attributes: {
    icon: Schema.Attribute.Enumeration<["clock", "phone", "map-pin", "mail"]> &
      Schema.Attribute.DefaultTo<"clock">
    kind: Schema.Attribute.Enumeration<["text", "phone", "email"]> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<"text">
    label: Schema.Attribute.String & Schema.Attribute.Required
    values: Schema.Attribute.Component<"utilities.text", true>
  }
}

export interface SectionsDoctorAbout extends Struct.ComponentSchema {
  collectionName: "components_sections_doctor_abouts"
  info: {
    description: "«Про лікаря» on a doctor's page: their quote, a paragraph, their training, the procedures they do and a card to book them. The words are the doctor's, from the doctor whose page this is; the block holds only the headings."
    displayName: "Doctor about"
    icon: "information"
  }
  attributes: {
    bookingNote: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<"Зателефонуйте або залиште заявку">
    educationTitle: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<"Освіта та кваліфікація">
    servicesLink: Schema.Attribute.Component<"utilities.link", false>
    servicesTitle: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<"Напрямки лікаря">
    title: Schema.Attribute.String & Schema.Attribute.DefaultTo<"Про лікаря">
  }
}

export interface SectionsDoctorHero extends Struct.ComponentSchema {
  collectionName: "components_sections_doctor_heroes"
  info: {
    description: "The top of a doctor's page: their role, name, lead, the booking and phone buttons, the clinic's rating beside the doctor's facts, and their photograph. All but the rating and the button's words come from the doctor whose page this is."
    displayName: "Doctor hero"
    icon: "user"
  }
  attributes: {
    bookLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<"Записатися до лікаря">
    rating: Schema.Attribute.Component<"shared.rating", false>
  }
}

export interface SectionsDoctors extends Struct.ComponentSchema {
  collectionName: "components_sections_doctors"
  info: {
    description: "Dentists in a row or the whole team. With none picked, on a direction's page it shows the doctors linked to the direction, and on a procedure's page those linked to the procedure — or, with none, its direction's."
    displayName: "Doctors"
    icon: "user"
  }
  attributes: {
    display: Schema.Attribute.Enumeration<["row", "team"]> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<"row">
    doctors: Schema.Attribute.Relation<"oneToMany", "api::doctor.doctor">
    link: Schema.Attribute.Component<"utilities.link", false>
    subtitle: Schema.Attribute.Text
    title: Schema.Attribute.String
  }
}

export interface SectionsTestimonials extends Struct.ComponentSchema {
  collectionName: "components_sections_testimonials"
  info: {
    description: ""
    displayName: "Testimonials"
    icon: "quote"
  }
  attributes: {
    links: Schema.Attribute.Component<"utilities.link", true>
    testimonials: Schema.Attribute.Component<"shared.testimonial", true>
    videoLabel: Schema.Attribute.String
    videoReviews: Schema.Attribute.Component<"shared.video-review", true>
    writtenLabel: Schema.Attribute.String
    title: Schema.Attribute.String
  }
}

export interface SectionsResults extends Struct.ComponentSchema {
  collectionName: "components_sections_results"
  info: {
    description: ""
    displayName: "Results"
    icon: "picture"
  }
  attributes: {
    display: Schema.Attribute.Enumeration<["carousel", "grid"]> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<"carousel">
    link: Schema.Attribute.Component<"utilities.link", false>
    showCaseStudies: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<false>
    subtitle: Schema.Attribute.Text
    title: Schema.Attribute.String
  }
}

export interface SharedPhotoPair extends Struct.ComponentSchema {
  collectionName: "components_shared_photo_pairs"
  info: {
    description: "A before and an after photograph of the same view, compared on a slider."
    displayName: "PhotoPair"
    icon: "picture"
  }
  attributes: {
    after: Schema.Attribute.Component<"utilities.basic-image", false> &
      Schema.Attribute.Required
    before: Schema.Attribute.Component<"utilities.basic-image", false> &
      Schema.Attribute.Required
  }
}

export interface SectionsMap extends Struct.ComponentSchema {
  collectionName: "components_sections_maps"
  info: {
    description: ""
    displayName: "Map"
    icon: "pin"
  }
  attributes: {
    address: Schema.Attribute.Text
    embedUrl: Schema.Attribute.String
    link: Schema.Attribute.Component<"utilities.link", false>
    title: Schema.Attribute.String
  }
}

export interface SectionsPriceList extends Struct.ComponentSchema {
  collectionName: "components_sections_price_lists"
  info: {
    description: "A price table. With prices picked, it shows those, each under its category's heading. With none picked, on a direction's page it shows every category of that direction in full. Elsewhere it falls back on the groups typed into it before the price list existed — left where the move to the list did not reach, for editors to see and clear; then the field goes."
    displayName: "PriceList"
    icon: "priceTag"
  }
  attributes: {
    groups: Schema.Attribute.Component<"shared.price-group", true>
    link: Schema.Attribute.Component<"utilities.link", false>
    note: Schema.Attribute.String
    prices: Schema.Attribute.Relation<"manyToMany", "api::price.price">
    title: Schema.Attribute.String
  }
}

export interface SectionsPriceCatalog extends Struct.ComponentSchema {
  collectionName: "components_sections_price_catalogs"
  info: {
    description: "The whole price list, as the prices page shows it: a search over it, the directions to jump between, and every direction's categories. The fields here name the section of categories no direction owns (consultations, scans, anaesthesia)."
    displayName: "PriceCatalog"
    icon: "priceTag"
  }
  attributes: {
    commonDescription: Schema.Attribute.Text
    commonIcon: Schema.Attribute.Component<"utilities.basic-image", false>
    commonLink: Schema.Attribute.Component<"utilities.link", false>
    commonName: Schema.Attribute.String
    commonTitle: Schema.Attribute.String
  }
}

export interface SectionsServices extends Struct.ComponentSchema {
  collectionName: "components_sections_services"
  info: {
    description: ""
    displayName: "Services"
    icon: "grid"
  }
  attributes: {
    callToAction: Schema.Attribute.Component<"shared.service", false>
    subtitle: Schema.Attribute.Text
    title: Schema.Attribute.String
  }
}

export interface SectionsVideoReviews extends Struct.ComponentSchema {
  collectionName: "components_sections_video_reviews"
  info: {
    description: ""
    displayName: "VideoReviews"
    icon: "play"
  }
  attributes: {
    link: Schema.Attribute.Component<"utilities.link", false>
    reviews: Schema.Attribute.Component<"shared.video-review", true>
    title: Schema.Attribute.String
  }
}

export interface SectionsWhyUs extends Struct.ComponentSchema {
  collectionName: "components_sections_why_us"
  info: {
    description: ""
    displayName: "WhyUs"
    icon: "star"
  }
  attributes: {
    image: Schema.Attribute.Component<"utilities.basic-image", false>
    reasons: Schema.Attribute.Component<
      "shared.image-with-title-and-description",
      true
    >
    subtitle: Schema.Attribute.Text
    title: Schema.Attribute.String
  }
}

export interface SectionsAdvantages extends Struct.ComponentSchema {
  collectionName: "components_sections_advantages"
  info: {
    description: "Why patients choose the clinic: the advantage set chosen here, drawn as a heading and a row of short cards."
    displayName: "Advantages"
    icon: "crown"
  }
  attributes: {
    set: Schema.Attribute.Relation<
      "oneToOne",
      "api::advantage-set.advantage-set"
    >
  }
}

export interface SectionsServiceExplorer extends Struct.ComponentSchema {
  collectionName: "components_sections_service_explorers"
  info: {
    description: "The services index: the directions as a list, with a panel that previews the one in hand, and two cards for a reader who is unsure or in pain."
    displayName: "ServiceExplorer"
    icon: "layout"
  }
  attributes: {
    callToAction: Schema.Attribute.Component<"shared.service", false>
    title: Schema.Attribute.String
    urgentDescription: Schema.Attribute.Text
    urgentTitle: Schema.Attribute.String
  }
}

export interface SectionsSteps extends Struct.ComponentSchema {
  collectionName: "components_sections_steps"
  info: {
    description: "How a procedure goes, as numbered steps."
    displayName: "Steps"
    icon: "bulletList"
  }
  attributes: {
    steps: Schema.Attribute.Component<"shared.icon-card", true>
    title: Schema.Attribute.String
  }
}

export interface SectionsSubservices extends Struct.ComponentSchema {
  collectionName: "components_sections_subservices"
  info: {
    description: "What a direction covers: its sub-services as a list that opens onto a sentence about each and a link to its page."
    displayName: "Subservices"
    icon: "bulletList"
  }
  attributes: {
    description: Schema.Attribute.Text
    title: Schema.Attribute.String
  }
}

export interface SectionsSymptoms extends Struct.ComponentSchema {
  collectionName: "components_sections_symptoms"
  info: {
    description: "When to see the dentist: a grid of signs, closed by a card that books a visit."
    displayName: "Symptoms"
    icon: "eye"
  }
  attributes: {
    callToAction: Schema.Attribute.Component<"shared.service", false>
    items: Schema.Attribute.Component<"shared.icon-card", true>
    title: Schema.Attribute.String
  }
}

export interface SharedIconCard extends Struct.ComponentSchema {
  collectionName: "components_shared_icon_cards"
  info: {
    description: "A card with a line icon, a few words and, where there is one, a photograph: a symptom, a step of a procedure, an advantage."
    displayName: "IconCard"
    icon: "apps"
  }
  attributes: {
    icon: Schema.Attribute.Enumeration<
      [
        "tooth",
        "pain",
        "bite",
        "cold",
        "spot",
        "food",
        "smell",
        "swell",
        "dark",
        "drop",
        "recession",
        "mobile",
        "crooked",
        "gap",
        "click",
        "head",
        "clock",
        "sparkle",
        "cup",
        "child",
        "broken",
        "missing",
        "search",
        "shield",
        "spark",
        "check",
        "heart",
        "monitor",
        "document",
        "award",
      ]
    >
    image: Schema.Attribute.Component<"utilities.basic-image", false>
    text: Schema.Attribute.Text
    title: Schema.Attribute.String
  }
}

export interface SharedPriceGroup extends Struct.ComponentSchema {
  collectionName: "components_shared_price_groups"
  info: {
    description: ""
    displayName: "PriceGroup"
    icon: "layer"
  }
  attributes: {
    rows: Schema.Attribute.Component<"shared.price-row", true>
    title: Schema.Attribute.String & Schema.Attribute.Required
  }
}

export interface SharedPriceRow extends Struct.ComponentSchema {
  collectionName: "components_shared_price_rows"
  info: {
    description: ""
    displayName: "PriceRow"
    icon: "priceTag"
  }
  attributes: {
    label: Schema.Attribute.String & Schema.Attribute.Required
    price: Schema.Attribute.String & Schema.Attribute.Required
  }
}

export interface SharedRating extends Struct.ComponentSchema {
  collectionName: "components_shared_ratings"
  info: {
    description: ""
    displayName: "Rating"
    icon: "star"
  }
  attributes: {
    label: Schema.Attribute.String & Schema.Attribute.Required
    link: Schema.Attribute.Component<"utilities.link", false>
    score: Schema.Attribute.Decimal &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<{ max: 5; min: 0 }, number>
  }
}

export interface SharedService extends Struct.ComponentSchema {
  collectionName: "components_shared_services"
  info: {
    description: ""
    displayName: "Service"
    icon: "medium"
  }
  attributes: {
    description: Schema.Attribute.Text
    icon: Schema.Attribute.Component<"utilities.basic-image", false>
    link: Schema.Attribute.Component<"utilities.link", false>
    name: Schema.Attribute.String & Schema.Attribute.Required
  }
}

export interface SharedCredential extends Struct.ComponentSchema {
  collectionName: "components_shared_credentials"
  info: {
    description: ""
    displayName: "Credential"
    icon: "book"
  }
  attributes: {
    label: Schema.Attribute.String & Schema.Attribute.Required
    value: Schema.Attribute.Text & Schema.Attribute.Required
  }
}

export interface SharedSocialLink extends Struct.ComponentSchema {
  collectionName: "components_shared_social_links"
  info: {
    description: "One messenger or social account. Upload a single-colour SVG mark: the site tints it with the brand colour and recolours it on hover."
    displayName: "SocialLink"
    icon: "link"
  }
  attributes: {
    href: Schema.Attribute.String & Schema.Attribute.Required
    icon: Schema.Attribute.Media<"images"> & Schema.Attribute.Required
    label: Schema.Attribute.String & Schema.Attribute.Required
  }
}

export interface SharedVideoReview extends Struct.ComponentSchema {
  collectionName: "components_shared_video_reviews"
  info: {
    description: "A patient's filmed review: the clip, and the quote under it."
    displayName: "VideoReview"
    icon: "play"
  }
  attributes: {
    quote: Schema.Attribute.Text & Schema.Attribute.Required
    videoUrl: Schema.Attribute.String
  }
}

export interface SharedTestimonial extends Struct.ComponentSchema {
  collectionName: "components_shared_testimonials"
  info: {
    description: ""
    displayName: "Testimonial"
    icon: "quote"
  }
  attributes: {
    authorName: Schema.Attribute.String & Schema.Attribute.Required
    authorNote: Schema.Attribute.String
    date: Schema.Attribute.Date
    photo: Schema.Attribute.Component<"utilities.basic-image", false>
    rating: Schema.Attribute.Decimal
    source: Schema.Attribute.String
    quote: Schema.Attribute.Text & Schema.Attribute.Required
  }
}

export interface SectionsFaq extends Struct.ComponentSchema {
  collectionName: "components_sections_faqs"
  info: {
    description: ""
    displayName: "Faq"
  }
  attributes: {
    accordions: Schema.Attribute.Component<"utilities.accordions", true>
    layout: Schema.Attribute.Enumeration<["panel", "cards"]> &
      Schema.Attribute.DefaultTo<"panel">
    subTitle: Schema.Attribute.String
    title: Schema.Attribute.String & Schema.Attribute.Required
  }
}

export interface SectionsFeaturesList extends Struct.ComponentSchema {
  collectionName: "components_sections_features_lists"
  info: {
    displayName: "FeaturesList"
  }
  attributes: {
    description: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "defaultCkEditor"
        }
      >
    features: Schema.Attribute.Component<
      "shared.image-with-title-and-description",
      true
    >
    listStyle: Schema.Attribute.Enumeration<["boxGrid", "grid", "list"]> &
      Schema.Attribute.DefaultTo<"list">
    mainImage: Schema.Attribute.Component<"shared.image-with-config", false>
    title: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "defaultCkEditor"
        }
      >
  }
}

export interface SectionsHeadingWithCtaButton extends Struct.ComponentSchema {
  collectionName: "components_sections_heading_with_cta_buttons"
  info: {
    description: ""
    displayName: "HeadingWithCTAButton"
  }
  attributes: {
    cta: Schema.Attribute.Component<"utilities.link", false>
    mark: Schema.Attribute.Enumeration<["none", "google"]> &
      Schema.Attribute.DefaultTo<"none">
    subText: Schema.Attribute.String
    title: Schema.Attribute.String & Schema.Attribute.Required
  }
}

export interface SectionsHero extends Struct.ComponentSchema {
  collectionName: "components_sections_heroes"
  info: {
    description: ""
    displayName: "Hero"
  }
  attributes: {
    description: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "defaultCkEditor"
        }
      >
    showContacts: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>
    backgroundFocusX: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 100
          min: 0
        },
        number
      > &
      Schema.Attribute.DefaultTo<50>
    backgroundFocusY: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          max: 100
          min: 0
        },
        number
      > &
      Schema.Attribute.DefaultTo<50>
    backgroundImage: Schema.Attribute.Component<"utilities.basic-image", false>
    backgroundImagePhone: Schema.Attribute.Component<
      "utilities.basic-image",
      false
    >
    backgroundVideo: Schema.Attribute.Media<"videos">
    figures: Schema.Attribute.Component<"shared.figure", true>
    images: Schema.Attribute.Component<"utilities.basic-image", true>
    links: Schema.Attribute.Component<"utilities.link", true>
    serviceTags: Schema.Attribute.Component<"utilities.text", true>
    note: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "defaultCkEditor"
        }
      >
    tag: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "defaultCkEditor"
        }
      >
    title: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "defaultCkEditor"
        }
      >
  }
}

export interface SectionsImageWithCtaButton extends Struct.ComponentSchema {
  collectionName: "components_sections_image_with_cta_buttons"
  info: {
    description: ""
    displayName: "ImageWithCTAButton"
  }
  attributes: {
    image: Schema.Attribute.Component<"utilities.basic-image", false>
    link: Schema.Attribute.Component<"utilities.link", false>
    subText: Schema.Attribute.String
    title: Schema.Attribute.String & Schema.Attribute.Required
  }
}

export interface SectionsStatistics extends Struct.ComponentSchema {
  collectionName: "components_sections_statistics"
  info: {
    displayName: "Statistics"
  }
  attributes: {
    figures: Schema.Attribute.Component<"shared.figure", true>
  }
}

export interface SeoUtilitiesSeo extends Struct.ComponentSchema {
  collectionName: "components_seo_utilities_seos"
  info: {
    description: ""
    displayName: "Seo"
    icon: "search"
  }
  attributes: {
    applicationName: Schema.Attribute.String
    canonicalUrl: Schema.Attribute.String
    keywords: Schema.Attribute.Text
    metaDescription: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160
      }>
    metaImage: Schema.Attribute.Media<"images">
    metaRobots: Schema.Attribute.Enumeration<
      [
        "all",
        "index",
        "index,follow",
        "noindex",
        "noindex,follow",
        "noindex,nofollow",
        "none",
        "noarchive",
        "nosnippet",
        "max-snippet",
      ]
    > &
      Schema.Attribute.DefaultTo<"all">
    metaTitle: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60
      }>
    og: Schema.Attribute.Component<"seo-utilities.seo-og", false>
    structuredData: Schema.Attribute.JSON
    twitter: Schema.Attribute.Component<"seo-utilities.seo-twitter", false>
  }
}

export interface SeoUtilitiesSeoOg extends Struct.ComponentSchema {
  collectionName: "components_seo_utilities_seo_ogs"
  info: {
    displayName: "SeoOg"
    icon: "oneToMany"
  }
  attributes: {
    description: Schema.Attribute.String
    image: Schema.Attribute.Media<"images">
    siteName: Schema.Attribute.String
    title: Schema.Attribute.String
    type: Schema.Attribute.Enumeration<["website", "article"]> &
      Schema.Attribute.DefaultTo<"website">
    url: Schema.Attribute.String
  }
}

export interface SeoUtilitiesSeoTwitter extends Struct.ComponentSchema {
  collectionName: "components_seo_utilities_seo_twitters"
  info: {
    displayName: "SeoTwitter"
    icon: "oneToMany"
  }
  attributes: {
    card: Schema.Attribute.String
    creator: Schema.Attribute.String
    creatorId: Schema.Attribute.String
    description: Schema.Attribute.String
    images: Schema.Attribute.Media<"images", true>
    siteId: Schema.Attribute.String
    title: Schema.Attribute.String
  }
}

export interface SeoUtilitiesSocialIcons extends Struct.ComponentSchema {
  collectionName: "components_seo_utilities_social_icons"
  info: {
    displayName: "SocialIcons"
  }
  attributes: {
    socials: Schema.Attribute.Component<"utilities.image-with-link", true>
    title: Schema.Attribute.String
  }
}

export interface SharedFact extends Struct.ComponentSchema {
  collectionName: "components_shared_facts"
  info: {
    description: "A short fact in two lines: the words that stand out («Брекети») and the ones under them («та елайнери»)."
    displayName: "Fact"
    icon: "bulletList"
  }
  attributes: {
    note: Schema.Attribute.String
    value: Schema.Attribute.String & Schema.Attribute.Required
  }
}

export interface SharedFigure extends Struct.ComponentSchema {
  collectionName: "components_shared_figures"
  info: {
    displayName: "Figure"
  }
  attributes: {
    description: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "defaultCkEditor"
        }
      >
    number: Schema.Attribute.Decimal
    prefix: Schema.Attribute.String
    suffix: Schema.Attribute.String
  }
}

export interface SharedImageWithConfig extends Struct.ComponentSchema {
  collectionName: "components_shared_image_with_configs"
  info: {
    displayName: "ImageWithConfig"
  }
  attributes: {
    image: Schema.Attribute.Component<"utilities.basic-image", false>
    position: Schema.Attribute.Enumeration<["left", "right"]>
  }
}

export interface SharedImageWithTitleAndDescription
  extends Struct.ComponentSchema {
  collectionName: "components_shared_image_with_title_and_descriptions"
  info: {
    displayName: "ImageWithTitleAndDescription"
  }
  attributes: {
    description: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "defaultCkEditor"
        }
      >
    image: Schema.Attribute.Component<"utilities.basic-image", false>
    title: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "defaultCkEditor"
        }
      >
  }
}

export interface UtilitiesAccordions extends Struct.ComponentSchema {
  collectionName: "components_utilities_accordions"
  info: {
    description: ""
    displayName: "Accordions"
  }
  attributes: {
    answer: Schema.Attribute.Text
    question: Schema.Attribute.String & Schema.Attribute.Required
  }
}

export interface UtilitiesBasicImage extends Struct.ComponentSchema {
  collectionName: "components_utilities_basic_images"
  info: {
    displayName: "BasicImage"
  }
  attributes: {
    alt: Schema.Attribute.String
    fallbackSrc: Schema.Attribute.String
    height: Schema.Attribute.Integer
    media: Schema.Attribute.Media<"images" | "videos"> &
      Schema.Attribute.Required
    width: Schema.Attribute.Integer
  }
}

export interface UtilitiesCkEditorContent extends Struct.ComponentSchema {
  collectionName: "components_utilities_ck_editor_contents"
  info: {
    displayName: "CkEditorContent"
  }
  attributes: {
    content: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "defaultCkEditor"
        }
      >
  }
}

export interface UtilitiesCkEditorText extends Struct.ComponentSchema {
  collectionName: "components_utilities_ck_editor_texts"
  info: {
    displayName: "CkEditorText"
  }
  attributes: {
    content: Schema.Attribute.RichText &
      Schema.Attribute.CustomField<
        "plugin::ckeditor5.CKEditor",
        {
          preset: "simpleCkEditor"
        }
      >
  }
}

export interface UtilitiesImageWithLink extends Struct.ComponentSchema {
  collectionName: "components_utilities_image_with_links"
  info: {
    description: ""
    displayName: "ImageWithLink"
  }
  attributes: {
    image: Schema.Attribute.Component<"utilities.basic-image", false>
    link: Schema.Attribute.Component<"utilities.link", false>
  }
}

export interface UtilitiesLink extends Struct.ComponentSchema {
  collectionName: "components_utilities_links"
  info: {
    displayName: "Link"
  }
  attributes: {
    decorations: Schema.Attribute.Component<"utilities.link-decorations", false>
    href: Schema.Attribute.String & Schema.Attribute.Required
    label: Schema.Attribute.String & Schema.Attribute.Required
    newTab: Schema.Attribute.Boolean &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<false>
    page: Schema.Attribute.Relation<"oneToOne", "api::page.page">
    type: Schema.Attribute.Enumeration<["external", "page"]> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<"page">
  }
}

export interface UtilitiesLinkDecorations extends Struct.ComponentSchema {
  collectionName: "components_utilities_link_decorations"
  info: {
    displayName: "LinkDecorations"
  }
  attributes: {
    disableAnimations: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<false>
    hasIcons: Schema.Attribute.Boolean &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<false>
    leftIcon: Schema.Attribute.Component<"utilities.basic-image", false>
    rightIcon: Schema.Attribute.Component<"utilities.basic-image", false>
    size: Schema.Attribute.Enumeration<
      ["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"]
    > &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<"default">
    variant: Schema.Attribute.Enumeration<
      ["default", "destructive", "outline", "secondary", "ghost", "link"]
    > &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<"link">
  }
}

export interface UtilitiesLinksWithTitle extends Struct.ComponentSchema {
  collectionName: "components_utilities_links_with_titles"
  info: {
    displayName: "LinksWithTitle"
  }
  attributes: {
    links: Schema.Attribute.Component<"utilities.link", true>
    title: Schema.Attribute.String
  }
}

export interface UtilitiesText extends Struct.ComponentSchema {
  collectionName: "components_utilities_texts"
  info: {
    displayName: "Text"
  }
  attributes: {
    text: Schema.Attribute.String
  }
}

export interface UtilitiesTipTapRichText extends Struct.ComponentSchema {
  collectionName: "components_utilities_tip_tap_rich_texts"
  info: {
    displayName: "TipTapRichText"
    icon: "layer"
  }
  attributes: {
    content: Schema.Attribute.Text &
      Schema.Attribute.CustomField<
        "plugin::tiptap-editor.RichText",
        {
          preset: "everything"
        }
      >
  }
}

export interface SectionsDeviceHero extends Struct.ComponentSchema {
  collectionName: "components_sections_device_heroes"
  info: {
    description: "The top of a page about a piece of equipment: a tag, a title of up to three lines (one per line; the second is set in and coloured), the lead, the booking and phone buttons, a price note with the amount of the price list entry it picks, and the device in a ring with cards floating beside it. A row of facts closes it."
    displayName: "Device hero"
    icon: "monitor"
  }
  attributes: {
    bookLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<"Записатися →">
    chips: Schema.Attribute.Component<"shared.device-chip", true> &
      Schema.Attribute.SetMinMax<{ max: 3 }, number>
    facts: Schema.Attribute.Component<"shared.fact", true> &
      Schema.Attribute.SetMinMax<{ max: 4 }, number>
    image: Schema.Attribute.Component<"utilities.basic-image", false>
    lead: Schema.Attribute.Text
    price: Schema.Attribute.Relation<"oneToOne", "api::price.price">
    priceNote: Schema.Attribute.String
    tag: Schema.Attribute.String
    title: Schema.Attribute.Text &
      Schema.Attribute.Required
  }
}

export interface SectionsScanCounter extends Struct.ComponentSchema {
  collectionName: "components_sections_scan_counters"
  info: {
    description: "A dark block about how the device works: a kicker, a title and a paragraph with up to three small figures under it, beside a ring whose number counts up as it comes into view."
    displayName: "Scan counter"
    icon: "refresh"
  }
  attributes: {
    count: Schema.Attribute.Integer &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<{ min: 0 }, number>
    countLabel: Schema.Attribute.String
    kicker: Schema.Attribute.String
    stats: Schema.Attribute.Component<"shared.fact", true> &
      Schema.Attribute.SetMinMax<{ max: 3 }, number>
    text: Schema.Attribute.Text
    title: Schema.Attribute.String &
      Schema.Attribute.Required
  }
}

export interface SectionsComparison extends Struct.ComponentSchema {
  collectionName: "components_sections_comparisons"
  info: {
    description: "The usual way against this one: a heading and a line, a picture with a label over it, and two columns compared line by line, with a booking button under them."
    displayName: "Comparison"
    icon: "layout"
  }
  attributes: {
    afterLabel: Schema.Attribute.String &
      Schema.Attribute.Required
    beforeLabel: Schema.Attribute.String &
      Schema.Attribute.Required
    bookLabel: Schema.Attribute.String
    description: Schema.Attribute.Text
    image: Schema.Attribute.Component<"utilities.basic-image", false>
    imageLabel: Schema.Attribute.String
    rows: Schema.Attribute.Component<"shared.comparison-row", true>
    title: Schema.Attribute.String &
      Schema.Attribute.Required
  }
}

export interface SectionsScanGuide extends Struct.ComponentSchema {
  collectionName: "components_sections_scan_guides"
  info: {
    description: "«What a scan shows»: a tab for each treatment, and under them the chosen tab's points beside a card with the studies it may call for, a note that the doctor picks which, and the one price any study costs."
    displayName: "Scan guide"
    icon: "search"
  }
  attributes: {
    bookLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<"Записатися →">
    description: Schema.Attribute.Text
    note: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<"Яке саме дослідження потрібне — визначить лікар після огляду. Іноді достатньо одного знімка, іноді потрібно поєднати кілька.">
    price: Schema.Attribute.Relation<"oneToOne", "api::price.price">
    priceNote: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<"Будь-яке дослідження">
    tabs: Schema.Attribute.Component<"shared.scan-tab", true>
    title: Schema.Attribute.String &
      Schema.Attribute.Required
  }
}

export interface SectionsDoseComparison extends Struct.ComponentSchema {
  collectionName: "components_sections_dose_comparisons"
  info: {
    description: "A dark block on safety: a kicker, a title, a paragraph and its points, beside bars comparing doses, which grow as the block comes into view."
    displayName: "Dose comparison"
    icon: "shield"
  }
  attributes: {
    bars: Schema.Attribute.Component<"shared.dose-bar", true>
    chartTitle: Schema.Attribute.String
    kicker: Schema.Attribute.String
    note: Schema.Attribute.String
    points: Schema.Attribute.Component<"utilities.text", true>
    text: Schema.Attribute.Text
    title: Schema.Attribute.String &
      Schema.Attribute.Required
  }
}

export interface SectionsDeviceFeatures extends Struct.ComponentSchema {
  collectionName: "components_sections_device_features"
  info: {
    description: "Why this device: a kicker, a title and badges, a large photograph with a caption, and the device's features as cards beside it."
    displayName: "Device features"
    icon: "award"
  }
  attributes: {
    badges: Schema.Attribute.Component<"utilities.text", true>
    features: Schema.Attribute.Component<"shared.icon-card", true> &
      Schema.Attribute.SetMinMax<{ max: 4 }, number>
    image: Schema.Attribute.Component<"utilities.basic-image", false>
    imageNote: Schema.Attribute.String
    imageTitle: Schema.Attribute.String
    kicker: Schema.Attribute.String
    title: Schema.Attribute.String &
      Schema.Attribute.Required
  }
}

export interface SectionsTimeline extends Struct.ComponentSchema {
  collectionName: "components_sections_timelines"
  info: {
    description: "How a visit goes, as numbered steps along a line that fills in as it comes into view."
    displayName: "Timeline"
    icon: "clock"
  }
  attributes: {
    steps: Schema.Attribute.Component<"shared.timeline-step", true>
    title: Schema.Attribute.String &
      Schema.Attribute.Required
  }
}

export interface SectionsPriceCards extends Struct.ComponentSchema {
  collectionName: "components_sections_price_cards"
  info: {
    description: "Studies as cards with their prices, read from the price list, a booking button on each, and a link to all the prices."
    displayName: "Price cards"
    icon: "priceTag"
  }
  attributes: {
    bookLabel: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<"Записатися →">
    cards: Schema.Attribute.Component<"shared.price-card", true>
    link: Schema.Attribute.Component<"utilities.link", false>
    title: Schema.Attribute.String &
      Schema.Attribute.Required
  }
}

export interface SectionsGallery extends Struct.ComponentSchema {
  collectionName: "components_sections_galleries"
  info: {
    description: "Photographs under a heading: the first large, the next two beside it."
    displayName: "Gallery"
    icon: "picture"
  }
  attributes: {
    images: Schema.Attribute.Component<"shared.captioned-image", true> &
      Schema.Attribute.SetMinMax<{ max: 3 }, number>
    title: Schema.Attribute.String
  }
}

export interface SharedDeviceChip extends Struct.ComponentSchema {
  collectionName: "components_shared_device_chips"
  info: {
    description: "A small card floating beside the device in a hero: a short mark in a tile («DE»), a caption over a value. A dark one stands out from the white."
    displayName: "Device chip"
    icon: "star"
  }
  attributes: {
    dark: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<false>
    label: Schema.Attribute.String
    mark: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{ maxLength: 4 }>
    value: Schema.Attribute.String &
      Schema.Attribute.Required
  }
}

export interface SharedComparisonRow extends Struct.ComponentSchema {
  collectionName: "components_shared_comparison_rows"
  info: {
    description: "One line of a two-column comparison: how the usual way does it, and how this one does."
    displayName: "Comparison row"
    icon: "bulletList"
  }
  attributes: {
    after: Schema.Attribute.String &
      Schema.Attribute.Required
    before: Schema.Attribute.String &
      Schema.Attribute.Required
  }
}

export interface SharedScanTab extends Struct.ComponentSchema {
  collectionName: "components_shared_scan_tabs"
  info: {
    description: "One tab of «what a scan shows»: the concern it answers, what the scan shows for it, and the studies it may call for — the doctor picks which. The points are written one per line."
    displayName: "Scan tab"
    icon: "search"
  }
  attributes: {
    headline: Schema.Attribute.Text
    icon: Schema.Attribute.Component<"utilities.basic-image", false>
    kicker: Schema.Attribute.String
    name: Schema.Attribute.String &
      Schema.Attribute.Required
    photo: Schema.Attribute.Component<"utilities.basic-image", false>
    points: Schema.Attribute.Text
    studies: Schema.Attribute.Component<"shared.scan-study", true>
  }
}

export interface SharedScanStudy extends Struct.ComponentSchema {
  collectionName: "components_shared_scan_studies"
  info: {
    description: "A study a scan-guide tab may call for: its kind, shown as a small mark (2D, 3D or ТРГ), and its name."
    displayName: "Scan study"
    icon: "search"
  }
  attributes: {
    name: Schema.Attribute.String &
      Schema.Attribute.Required
    tag: Schema.Attribute.String &
      Schema.Attribute.Required
  }
}

export interface SharedDoseBar extends Struct.ComponentSchema {
  collectionName: "components_shared_dose_bars"
  info: {
    description: "One bar of a dose comparison: what it is, its dose as written, and the bar's length as a share of the longest. The clinic's own bars are drawn bright."
    displayName: "Dose bar"
    icon: "chartBubble"
  }
  attributes: {
    label: Schema.Attribute.String &
      Schema.Attribute.Required
    ours: Schema.Attribute.Boolean &
      Schema.Attribute.DefaultTo<false>
    share: Schema.Attribute.Integer &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<{ min: 0; max: 100 }, number> &
      Schema.Attribute.DefaultTo<10>
    value: Schema.Attribute.String &
      Schema.Attribute.Required
  }
}

export interface SharedTimelineStep extends Struct.ComponentSchema {
  collectionName: "components_shared_timeline_steps"
  info: {
    description: "A step of a numbered timeline: how long it takes, what it is, and a line about it."
    displayName: "Timeline step"
    icon: "clock"
  }
  attributes: {
    text: Schema.Attribute.Text
    time: Schema.Attribute.String
    title: Schema.Attribute.String &
      Schema.Attribute.Required
  }
}

export interface SharedPriceCard extends Struct.ComponentSchema {
  collectionName: "components_shared_price_cards"
  info: {
    description: "A study as a card: a tag over its name and price, both read from the price list entry it picks, and a line about it."
    displayName: "Price card"
    icon: "priceTag"
  }
  attributes: {
    description: Schema.Attribute.Text
    price: Schema.Attribute.Relation<"oneToOne", "api::price.price">
    tag: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{ maxLength: 8 }>
  }
}

export interface SharedCaptionedImage extends Struct.ComponentSchema {
  collectionName: "components_shared_captioned_images"
  info: {
    description: "A photograph with a short caption laid over its corner."
    displayName: "Captioned image"
    icon: "picture"
  }
  attributes: {
    caption: Schema.Attribute.String
    image: Schema.Attribute.Component<"utilities.basic-image", false>
  }
}

declare module "@strapi/strapi" {
  export module Public {
    export interface ComponentSchemas {
      "sections.device-hero": SectionsDeviceHero
      "sections.scan-counter": SectionsScanCounter
      "sections.comparison": SectionsComparison
      "sections.scan-guide": SectionsScanGuide
      "sections.dose-comparison": SectionsDoseComparison
      "sections.device-features": SectionsDeviceFeatures
      "sections.timeline": SectionsTimeline
      "sections.price-cards": SectionsPriceCards
      "sections.gallery": SectionsGallery
      "shared.device-chip": SharedDeviceChip
      "shared.comparison-row": SharedComparisonRow
      "shared.scan-tab": SharedScanTab
      "shared.scan-study": SharedScanStudy
      "shared.dose-bar": SharedDoseBar
      "shared.timeline-step": SharedTimelineStep
      "shared.price-card": SharedPriceCard
      "shared.captioned-image": SharedCaptionedImage
      "elements.footer-item": ElementsFooterItem
      "forms.contact-form": FormsContactForm
      "forms.lead-form": FormsLeadForm
      "forms.newsletter-form": FormsNewsletterForm
      "layout.navbar-item": LayoutNavbarItem
      "sections.advantages": SectionsAdvantages
      "sections.animated-logo-row": SectionsAnimatedLogoRow
      "sections.carousel": SectionsCarousel
      "sections.case-study": SectionsCaseStudy
      "sections.contacts": SectionsContacts
      "sections.cta-banner": SectionsCtaBanner
      "sections.doctor-about": SectionsDoctorAbout
      "sections.doctor-hero": SectionsDoctorHero
      "sections.doctors": SectionsDoctors
      "sections.faq": SectionsFaq
      "sections.features-list": SectionsFeaturesList
      "sections.heading-with-cta-button": SectionsHeadingWithCtaButton
      "sections.hero": SectionsHero
      "sections.image-with-cta-button": SectionsImageWithCtaButton
      "sections.results": SectionsResults
      "sections.map": SectionsMap
      "sections.price-catalog": SectionsPriceCatalog
      "sections.price-list": SectionsPriceList
      "sections.service-explorer": SectionsServiceExplorer
      "sections.services": SectionsServices
      "sections.statistics": SectionsStatistics
      "sections.steps": SectionsSteps
      "sections.subservices": SectionsSubservices
      "sections.symptoms": SectionsSymptoms
      "sections.testimonials": SectionsTestimonials
      "sections.video-reviews": SectionsVideoReviews
      "sections.why-us": SectionsWhyUs
      "seo-utilities.seo": SeoUtilitiesSeo
      "seo-utilities.seo-og": SeoUtilitiesSeoOg
      "seo-utilities.seo-twitter": SeoUtilitiesSeoTwitter
      "seo-utilities.social-icons": SeoUtilitiesSocialIcons
      "shared.case-stage": SharedCaseStage
      "shared.contact-item": SharedContactItem
      "shared.credential": SharedCredential
      "shared.fact": SharedFact
      "shared.figure": SharedFigure
      "shared.icon-card": SharedIconCard
      "shared.image-with-config": SharedImageWithConfig
      "shared.image-with-title-and-description": SharedImageWithTitleAndDescription
      "shared.photo-pair": SharedPhotoPair
      "shared.price-group": SharedPriceGroup
      "shared.price-row": SharedPriceRow
      "shared.rating": SharedRating
      "shared.service": SharedService
      "shared.social-link": SharedSocialLink
      "shared.testimonial": SharedTestimonial
      "shared.video-review": SharedVideoReview
      "utilities.accordions": UtilitiesAccordions
      "utilities.basic-image": UtilitiesBasicImage
      "utilities.ck-editor-content": UtilitiesCkEditorContent
      "utilities.ck-editor-text": UtilitiesCkEditorText
      "utilities.image-with-link": UtilitiesImageWithLink
      "utilities.link": UtilitiesLink
      "utilities.link-decorations": UtilitiesLinkDecorations
      "utilities.links-with-title": UtilitiesLinksWithTitle
      "utilities.text": UtilitiesText
      "utilities.tip-tap-rich-text": UtilitiesTipTapRichText
    }
  }
}

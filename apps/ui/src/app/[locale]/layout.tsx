import "@/styles/globals.css"

import type { Metadata, Viewport } from "next"
import { notFound } from "next/navigation"
import Script from "next/script"
import { setRequestLocale } from "next-intl/server"

import { ErrorBoundary } from "@/components/elementary/ErrorBoundary"
import { LeadFormLinks } from "@/components/elementary/LeadFormLinks"
import StrapiPreviewListener from "@/components/elementary/StrapiPreviewListener"
import { TailwindIndicator } from "@/components/elementary/TailwindIndicator"
import ClinicStructuredData from "@/components/page-builder/components/seo-utilities/ClinicStructuredData"
import StrapiFooter from "@/components/page-builder/single-types/footer/StrapiFooter"
import StrapiNavbar from "@/components/page-builder/single-types/navbar/StrapiNavbar"
import { ClientProviders } from "@/components/providers/ClientProviders"
import { ServerProviders } from "@/components/providers/ServerProviders"
import TrackingScripts from "@/components/providers/TrackingScripts"
import { Toaster } from "@/components/ui/sonner"
import { debugStaticParams } from "@/lib/build"
import { fontNunito, fontOpenSans } from "@/lib/fonts"
import { isValidLocale, routing } from "@/lib/navigation"
import { cn } from "@/lib/styles"

export function generateStaticParams() {
  const locales = routing.locales.map((locale) => ({ locale }))
  debugStaticParams(locales, "[locale]")

  return locales
}

export const metadata: Metadata = {
  // Each page sets its own title from Strapi SEO; this is only the fallback,
  // and there is no suffix template because those titles already carry the
  // clinic name.
  title: "Нова Посмішка — сімейна стоматологія в Житомирі",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
}

// Light only, said to the browser as well as to the theme provider: without
// this Safari on a phone in night mode still draws its own parts — form
// controls, the scrollbar, the page behind an image while it loads — in dark.
export const viewport: Viewport = {
  colorScheme: "light",
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params

  if (!isValidLocale(locale)) {
    notFound()
  }
  // Enable static rendering
  // https://next-intl-docs.vercel.app/docs/getting-started/app-router/with-i18n-routing#static-rendering
  setRequestLocale(locale)

  /**
   * This allows you to make following env variables RUNTIME.
   *
   * Following variables aren't going to be embedded during the build-time. To avoid embedding,
   * you must not use "NEXT_PUBLIC_" prefix for env variable that you want to keep
   * private and dynamic at runtime.
   *
   * Instead, use this method to pass only the required env variables to the client side.
   * To access them from CSR or SSR context, read them using `getEnvVar()` helper.
   *
   * Do not include "STRAPI_URL", we want to keep it private (hence why we use proxying).
   */
  const CSR_ENVs = [
    "NODE_ENV",
    "DEBUG_STRAPI_CLIENT_API_CALLS",
    "SHOW_NON_BLOCKING_ERRORS",
    "APP_PUBLIC_URL",
    "IMGPROXY_URL",
  ]

  return (
    // The font variables belong on <HTML>: the design system defines
    // --font-sans in terms of --font-open-sans at :root, and a reference that
    // resolves nowhere makes the whole declaration invalid — which is why the
    // site was rendering in the system stack rather than Open Sans.
    <html
      // Tells Next the page scrolls smoothly, so it can switch that off for
      // the jump to the top of a new route: otherwise a route change glides
      // up from wherever the reader was, and every section on the way is
      // revealed before the page has settled.
      data-scroll-behavior="smooth"
      lang={locale}
      suppressHydrationWarning
      className={cn(fontOpenSans.variable, fontNunito.variable)}
    >
      <head>
        <meta
          name="google-site-verification"
          content="2ylYlPw7taPwt9PdrBcgVihm6YG4snF446pEiUM-EcY"
        />
        <Script id="csr-config" strategy="beforeInteractive">
          {`
         window.CSR_CONFIG = window.CSR_CONFIG || {};
         window.CSR_CONFIG = ${JSON.stringify({
           ...CSR_ENVs.reduce(
             (acc, curr) => {
               acc[curr] = process.env?.[curr]

               return acc
             },
             {} as Record<string, string | undefined>
           ),
         })};
       `}
        </Script>
        {/* The screen's height on arrival, as --screen-h, kept until the
            width changes (a turn of the phone). In-app browsers such as
            Telegram's fold their bars away on scroll by resizing the page
            itself, so even `svh` follows them there, and the photo hero
            sized by it kept rescaling its picture as the reader scrolled. */}
        <Script id="screen-height" strategy="beforeInteractive">
          {`(function(){var d=document.documentElement,w=0;function f(){if(innerWidth===w)return;w=innerWidth;d.style.setProperty("--screen-h",innerHeight+"px")}f();addEventListener("resize",f)})()`}
        </Script>
      </head>
      <body className="min-h-screen font-sans antialiased">
        <TrackingScripts />
        <ServerProviders>
          <StrapiPreviewListener />
          <ClientProviders>
            <div className="group relative flex min-h-screen flex-col">
              <ErrorBoundary showErrorMessage>
                <StrapiNavbar locale={locale} />
              </ErrorBoundary>

              {/* A page that opens on a photo hero starts at the very top,
                  with the header lying over it. */}
              <div className="photo-hero:-mt-15 lg:photo-hero:-mt-26.5 flex-1">
                <div>{children}</div>
              </div>

              <TailwindIndicator />

              <Toaster />

              <LeadFormLinks />

              <ErrorBoundary hideFallback>
                <StrapiFooter locale={locale} />
              </ErrorBoundary>

              {/* Its own boundary: a fault in the markup must not take the
                  footer with it. */}
              <ErrorBoundary hideFallback>
                <ClinicStructuredData locale={locale} />
              </ErrorBoundary>
            </div>
          </ClientProviders>
        </ServerProviders>
      </body>
    </html>
  )
}

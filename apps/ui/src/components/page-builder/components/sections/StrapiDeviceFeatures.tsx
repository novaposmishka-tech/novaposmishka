import "server-only"

import type { Data } from "@repo/strapi-types"

import { Container } from "@/components/elementary/Container"
import { PointerEffects } from "@/components/elementary/PointerEffects"
import { ServiceIcon } from "@/components/icons/ServiceIcon"
import { StrapiBasicImage } from "@/components/page-builder/components/utilities/StrapiBasicImage"
import Typography from "@/components/typography"
import type { PageBuilderComponentProps } from "@/types/general"

/**
 * Why this device: a kicker and a title with badges at the right, then a
 * large photograph of it, slowly drifting, with a caption over its foot,
 * and its features as cards beside it — two rows of two at a desktop, the
 * photograph across the top on a tablet and everything in one column on a
 * phone.
 *
 * As the block comes into view the photograph opens upward out of its frame
 * and the cards rise one after another. Under a mouse a card leans toward
 * the pointer with a glow under it, and its icon turns once
 * (`PointerEffects`, `.feature-*` in globals.css).
 */
export function StrapiDeviceFeatures({
  component,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.device-features">
}) {
  const badges = component.badges ?? []
  const features = component.features ?? []

  return (
    <section>
      <PointerEffects />
      <Container className="flex flex-col gap-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex max-w-170 flex-col gap-3">
            {component.kicker && (
              <span className="text-sm text-[#8a95a0]">{component.kicker}</span>
            )}
            <Typography
              tag="h2"
              className="heading-reveal text-brand-ink mb-0! text-[1.75rem]! leading-[1.2]! font-normal! sm:text-[clamp(1.75rem,3.4vw,2.625rem)]!"
            >
              {component.title}
            </Typography>
          </div>
          {badges.length > 0 && (
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {badges.map((badge) => (
                <li
                  key={badge.id}
                  className="text-brand-light rounded-full bg-[#f2f4f8] px-3.5 py-2 text-[0.8125rem] font-semibold"
                >
                  {badge.text}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div
          data-stagger
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]"
        >
          {component.image?.media && (
            <figure className="image-reveal relative m-0 min-h-80 overflow-hidden rounded-3xl bg-[#05101f] sm:col-span-2 sm:min-h-105 lg:col-span-1 lg:row-span-2 lg:min-h-0 lg:rounded-[36px]">
              <StrapiBasicImage
                component={component.image}
                fill
                sizes="(min-width: 1024px) 520px, 100vw"
                className="kenburns object-cover object-[50%_40%]"
              />
              {(component.imageNote || component.imageTitle) && (
                <figcaption className="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-[linear-gradient(180deg,rgba(5,16,31,0),rgba(5,16,31,.85))] p-6 text-white">
                  {component.imageNote && (
                    <span className="text-[0.8125rem] text-white/70">
                      {component.imageNote}
                    </span>
                  )}
                  {component.imageTitle && (
                    <span className="text-xl font-semibold">
                      {component.imageTitle}
                    </span>
                  )}
                </figcaption>
              )}
            </figure>
          )}

          {features.map((feature) => (
            <div
              key={feature.id}
              data-tilt
              data-spotlight
              className="lift feature-card relative flex flex-col gap-2.5 overflow-hidden rounded-3xl bg-white p-6 shadow-[0_0_0_1px_#eef0f4,0_6px_24px_-14px_rgba(20,40,60,.18)] hover:shadow-[0_0_0_1px_#e3e7ee,0_22px_40px_-22px_rgba(6,47,58,.45)]"
            >
              <span className="feature-icon bg-brand-gradient relative flex size-12 items-center justify-center rounded-2xl text-white">
                <ServiceIcon
                  name={feature.icon}
                  fallback="check"
                  className="size-6 stroke-white [&_*]:stroke-white"
                />
              </span>
              {feature.title && (
                <span className="text-brand-ink relative mt-1.5 text-lg font-semibold">
                  {feature.title}
                </span>
              )}
              {feature.text && (
                <span className="relative text-[0.9375rem]/[1.5] text-pretty text-[#5f6b73]">
                  {feature.text}
                </span>
              )}
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}

StrapiDeviceFeatures.displayName = "StrapiDeviceFeatures"

export default StrapiDeviceFeatures

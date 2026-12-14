import "server-only"

import type { Data } from "@repo/strapi-types"
import type { CSSProperties } from "react"

import { Container } from "@/components/elementary/Container"
import { StrapiBasicImage } from "@/components/page-builder/components/utilities/StrapiBasicImage"
import Typography from "@/components/typography"
import { cn } from "@/lib/styles"
import type { PageBuilderComponentProps } from "@/types/general"

/**
 * Photographs under a heading: the first large on the left, the next two
 * stacked beside it, each slowly drifting, zooming a touch under the
 * pointer, with its caption on a white pill over the corner. On a phone
 * they stack. As the block comes into view they open upward out of their
 * frames one after another (`.image-reveal`).
 */
export function StrapiGallery({
  component,
}: PageBuilderComponentProps & {
  component: Data.Component<"sections.gallery">
}) {
  const images = (component.images ?? []).filter((item) => item.image?.media)

  if (images.length === 0) {
    return <div hidden />
  }

  return (
    <section>
      <Container className="flex flex-col gap-7">
        {component.title && (
          <Typography
            tag="h2"
            className="heading-reveal text-brand-ink mb-0! text-[1.75rem]! leading-[1.2]! font-normal! sm:text-[clamp(1.75rem,3.4vw,2.625rem)]!"
          >
            {component.title}
          </Typography>
        )}

        {/* Three photos: a tall one beside two stacked. Fewer stand in one
            tall row, so no cell is left empty. */}
        <ul
          className={cn(
            "m-0 grid list-none auto-rows-[15rem] grid-cols-1 gap-4 p-0 sm:auto-rows-[16.25rem]",
            images.length > 1 && "sm:grid-cols-[1.5fr_1fr]"
          )}
        >
          {images.map((item, index) => (
            <li
              key={item.id}
              style={{ "--d": `${index * 120}ms` } as CSSProperties}
              className={cn(
                "image-reveal group/photo relative overflow-hidden rounded-3xl bg-[#eef5f7]",
                (index === 0 || images.length < 3) && "sm:row-span-2"
              )}
            >
              <div className="kenburns absolute inset-0">
                <StrapiBasicImage
                  component={item.image}
                  fill
                  sizes={
                    index === 0
                      ? "(min-width: 640px) 60vw, 100vw"
                      : "(min-width: 640px) 40vw, 100vw"
                  }
                  className="object-cover transition-transform duration-700 ease-(--ease-out) motion-safe:group-hover/photo:scale-106"
                />
              </div>
              {item.caption && (
                <span className="text-brand-light absolute bottom-4 left-4 rounded-full bg-white px-3.5 py-2 text-[0.8125rem] font-semibold">
                  {item.caption}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

StrapiGallery.displayName = "StrapiGallery"

export default StrapiGallery

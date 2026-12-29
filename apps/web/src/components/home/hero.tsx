import { getImageProps } from "next/image";
import { HERO_IMAGE, HERO_IMAGE_WIDE } from "@/lib/data";

/**
 * Image-only hero. The whole poster is always shown at its natural aspect
 * ratio (never cropped). Wide screens (md+) get a version with generated side
 * panels, phones get the original portrait poster. <picture> makes each
 * device download only the one it shows.
 */
export function Hero() {
  const common = {
    alt: "Friends celebrating at a street festival with flags, drums and confetti",
    sizes: "100vw",
    quality: 85,
    preload: true,
  };
  const {
    props: { srcSet: wide },
  } = getImageProps({ ...common, src: HERO_IMAGE_WIDE, width: 3200, height: 1799 });
  const {
    props: { srcSet: tall, ...rest },
  } = getImageProps({ ...common, src: HERO_IMAGE, width: 1440, height: 1799 });

  return (
    <section aria-label="EventSphere" className="w-full">
      <picture>
        <source media="(min-width: 768px)" srcSet={wide} />
        {/* eslint-disable-next-line jsx-a11y/alt-text -- alt comes from getImageProps via rest */}
        <img
          {...rest}
          srcSet={tall}
          className="block aspect-[1440/1799] h-auto w-full md:aspect-[3200/1799]"
        />
      </picture>
    </section>
  );
}

const SITE_URL = "https://stellun.space";

type SocialImage = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
};

type SeoPage = {
  title: string;
  description: string;
  canonicalPath: string;
  image: SocialImage;
  openGraphDescription?: string;
  noindex?: boolean;
};

export const SEO_IMAGES = {
  home: {
    src: "/og-home.png",
    alt: "STELLUN's astronomy, aviation, aerospace and STEM dashboard",
    width: 1200,
    height: 630,
  },
  about: {
    src: "/og-about.png",
    alt: "About STELLUN and its public science data sources",
    width: 1200,
    height: 630,
  },
  apod: {
    src: "/api/og/apod",
    alt: "NASA Astronomy Picture of the Day",
  },
  launches: {
    src: "/nasa-saturn-v.jpg",
    alt: "Saturn V rocket ready for launch",
    width: 640,
    height: 360,
  },
  sky: {
    src: "/nasa-moon.jpg",
    alt: "The Moon",
    width: 640,
    height: 639,
  },
  tracker: {
    src: "/nasa-iss.jpg",
    alt: "International Space Station in orbit around Earth",
    width: 640,
    height: 360,
  },
  satellite: {
    src: "/nasa-earth.jpg",
    alt: "Earth viewed from orbit",
    width: 640,
    height: 320,
  },
  spaceWeather: {
    src: "/nasa-sun.jpg",
    alt: "The Sun",
    width: 640,
    height: 360,
  },
  observingConditions: {
    src: "/nasa-star-map.jpg",
    alt: "A map of the night sky for observing",
    width: 640,
    height: 320,
  },
  asteroids: {
    src: "/nasa-crater.jpg",
    alt: "A cratered planetary surface",
    width: 640,
    height: 360,
  },
  deepSpace: {
    src: "/nasa-solar-sail.jpg",
    alt: "Solar sail spacecraft concept",
    width: 640,
    height: 360,
  },
  mars: {
    src: "/nasa-rover.jpg",
    alt: "Mars rover on the surface of Mars",
    width: 640,
    height: 360,
  },
  roman: {
    src: "/nasa-hubble.jpg",
    alt: "Hubble Space Telescope in orbit",
    width: 640,
    height: 360,
  },
  flow: {
    src: "/nasa-x57.jpg",
    alt: "NASA X-57 experimental aircraft",
    width: 640,
    height: 360,
  },
  intelligence: {
    src: "/nasa-webb.jpg",
    alt: "James Webb Space Telescope",
    width: 640,
    height: 360,
  },
  readingList: {
    src: "/nasa-spacesuit.jpg",
    alt: "NASA spacesuit illustrating aerospace study",
    width: 640,
    height: 360,
  },
  privacy: {
    src: "/og-privacy.png",
    alt: "STELLUN privacy information",
    width: 1200,
    height: 630,
  },
  terms: {
    src: "/og-terms.png",
    alt: "STELLUN terms of service",
    width: 1200,
    height: 630,
  },
} satisfies Record<string, SocialImage>;

const PLANET_IMAGES: Partial<Record<string, SocialImage>> = {
  earth: SEO_IMAGES.satellite,
  jupiter: {
    src: "/nasa-jupiter.jpg",
    alt: "Jupiter",
    width: 640,
    height: 320,
  },
  mars: {
    src: "/nasa-mars.jpg",
    alt: "Mars",
    width: 640,
    height: 320,
  },
  neptune: {
    src: "/nasa-neptune.jpg",
    alt: "Neptune",
    width: 640,
    height: 320,
  },
  saturn: {
    src: "/nasa-saturn.jpg",
    alt: "Saturn",
    width: 640,
    height: 320,
  },
  venus: {
    src: "/nasa-venus.jpg",
    alt: "Venus",
    width: 640,
    height: 320,
  },
};

export function deepSpaceImage(objectId: string): SocialImage {
  if (objectId === "sun") return SEO_IMAGES.spaceWeather;
  return PLANET_IMAGES[objectId] ?? SEO_IMAGES.deepSpace;
}

export function createSeoHead({
  title,
  description,
  canonicalPath,
  image,
  openGraphDescription = description,
  noindex = false,
}: SeoPage) {
  const canonicalUrl = new URL(canonicalPath, SITE_URL).href;
  const imageUrl = new URL(image.src, SITE_URL).href;

  return {
    meta: [
      { title },
      { name: "description", content: description },
      {
        name: "robots",
        content: noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large",
      },
      ...(noindex
        ? []
        : [
            { property: "og:title", content: title },
            { property: "og:description", content: openGraphDescription },
            { property: "og:type", content: "website" },
            { property: "og:locale", content: "en_US" },
            { property: "og:url", content: canonicalUrl },
            { property: "og:image", content: imageUrl },
            ...(image.width && image.height
              ? [
                  { property: "og:image:width", content: String(image.width) },
                  { property: "og:image:height", content: String(image.height) },
                ]
              : []),
            { property: "og:image:alt", content: image.alt },
            { property: "og:site_name", content: "STELLUN" },
            { name: "twitter:card", content: "summary_large_image" },
            { name: "twitter:title", content: title },
            { name: "twitter:description", content: description },
            { name: "twitter:image", content: imageUrl },
            { name: "twitter:image:alt", content: image.alt },
          ]),
    ],
    links: [{ rel: "canonical", href: canonicalUrl }],
  };
}

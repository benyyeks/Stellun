const SITE_URL = "https://stellun.space";
const SNAPSHOT_BASE = "/api/og/snapshot";

type SocialImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

type SeoPage = {
  title: string;
  description: string;
  canonicalPath: string;
  image: SocialImage;
  openGraphDescription?: string;
  twitterDescription?: string;
  noindex?: boolean;
};

function snapshotImage(slug: string, alt: string): SocialImage {
  return {
    src: `${SNAPSHOT_BASE}/${slug}`,
    alt: `Live STELLUN page snapshot: ${alt}`,
    width: 1200,
    height: 630,
  };
}

export const SEO_IMAGES = {
  home: snapshotImage("home", "astronomy, aviation, aerospace and STEM dashboard"),
  about: snapshotImage("about", "about STELLUN"),
  apod: snapshotImage("apod", "NASA Astronomy Picture of the Day"),
  launches: snapshotImage("launches", "launch tracking"),
  sky: snapshotImage("sky", "sky tonight"),
  tracker: snapshotImage("tracker", "orbit tracker"),
  satellite: snapshotImage("satellite", "satellite catalog object details"),
  spaceWeather: snapshotImage("weather", "space weather"),
  observingConditions: snapshotImage("conditions", "observing conditions"),
  asteroids: snapshotImage("neo", "near-Earth object watch"),
  deepSpace: snapshotImage("deepspace", "deep space tracker"),
  mars: snapshotImage("mars", "Mars exploration"),
  roman: snapshotImage("roman", "Roman Space Telescope mission"),
  flow: snapshotImage("flow", "aerospace flow visualization"),
  intelligence: snapshotImage("intelligence", "mission intelligence"),
  readingList: snapshotImage("reading-list", "aerospace reading list"),
  privacy: snapshotImage("privacy", "STELLUN privacy information"),
  terms: snapshotImage("terms", "STELLUN terms of service"),
} satisfies Record<string, SocialImage>;

const DEEP_SPACE_OBJECTS = new Set([
  "sun",
  "mercury",
  "venus",
  "earth",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
  "voyager1",
  "voyager2",
  "newhorizons",
  "parkersolarprobe",
  "jwst",
  "roman",
  "juno",
]);

export function deepSpaceImage(objectId: string): SocialImage {
  return DEEP_SPACE_OBJECTS.has(objectId)
    ? snapshotImage(`deepspace-${objectId}`, `deep space details for ${objectId}`)
    : SEO_IMAGES.deepSpace;
}

export function createSeoHead({
  title,
  description,
  canonicalPath,
  image,
  openGraphDescription = description,
  twitterDescription = description,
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
            { property: "og:image:width", content: String(image.width) },
            { property: "og:image:height", content: String(image.height) },
            { property: "og:image:alt", content: image.alt },
            { property: "og:site_name", content: "STELLUN" },
            { name: "twitter:card", content: "summary_large_image" },
            { name: "twitter:title", content: title },
            { name: "twitter:description", content: twitterDescription },
            { name: "twitter:image", content: imageUrl },
            { name: "twitter:image:alt", content: image.alt },
          ]),
    ],
    links: [{ rel: "canonical", href: canonicalUrl }],
  };
}

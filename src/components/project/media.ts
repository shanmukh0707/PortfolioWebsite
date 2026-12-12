/** Local project captures made by scripts/capture-screens.mjs. */
const PROJECT_MEDIA: Record<string, { src: string; alt: string; wide?: boolean; tall?: boolean }[]> = {
  hush: [
    { src: "/projects/hush/laptop.webp", alt: "Silent Consensus on a laptop", wide: true },
    { src: "/projects/hush/phone.webp", alt: "Silent Consensus on a phone", tall: true },
    { src: "/projects/hush/page.webp", alt: "How Silent Consensus works" },
    { src: "/projects/hush-private-checkins.jpg", alt: "Hush checking in privately with each person" },
  ],
  alivio: [
    { src: "/projects/alivio/laptop.webp", alt: "Alivio on a laptop", wide: true },
    { src: "/projects/alivio/phone.webp", alt: "Alivio on a phone", tall: true },
    { src: "/projects/alivio/full.webp", alt: "Alivio's landing page" },
  ],
  spatialsurge: [
    { src: "/projects/spatialsurge/laptop.webp", alt: "SpatialSurge's overview", wide: true },
    { src: "/projects/spatialsurge/panel-1.webp", alt: "The virtual cadaver panel" },
    { src: "/projects/spatialsurge/panel-2.webp", alt: "The AI assistant panel" },
    { src: "/projects/spatialsurge/panel-3.webp", alt: "The surgical task list" },
    { src: "/projects/spatialsurge/panel-4.webp", alt: "The voice status panel" },
  ],
  saathifly: [
    { src: "/projects/saathifly/laptop.webp", alt: "SaathiFly's waitlist page", wide: true },
    { src: "/projects/saathifly/phone.webp", alt: "SaathiFly on a phone", tall: true },
    { src: "/projects/saathifly/how.webp", alt: "How SaathiFly matches travellers" },
    { src: "/projects/saathifly/safety.webp", alt: "SaathiFly's safety section" },
  ],
  portfolio: [
    { src: "/projects/portfolio/laptop.webp", alt: "This site on a laptop", wide: true },
    { src: "/projects/portfolio/phone.webp", alt: "This site on a phone", tall: true },
  ],
};

export function projectMedia(slug: string) {
  return Object.hasOwn(PROJECT_MEDIA, slug) ? PROJECT_MEDIA[slug] : [];
}

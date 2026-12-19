export const siteConfig = {
  name: "The Unfiltered Manch",
  shortName: "Unfiltered Manch",
  tagline: "News Without Filters",
  description:
    "Breaking news, investigative reporting, and in-depth analysis across entertainment, travel, fashion, business, lifestyle, politics, auto, world affairs, technology, and more.",
  edition: "India Edition",
  /** Public newsroom address (Contact page, corrections, tips). */
  contactEmail: "theunfilteredmanch@gmail.com",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
} as const;

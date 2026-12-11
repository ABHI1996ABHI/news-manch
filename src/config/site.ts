export const siteConfig = {
  name: "The Daily Chronicle",
  shortName: "Chronicle",
  tagline: "Independent Journalism for a Connected World",
  description:
    "Breaking news, investigative reporting, and in-depth analysis across world affairs, technology, business, science, politics, culture, and sports.",
  edition: "International Edition",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
} as const;

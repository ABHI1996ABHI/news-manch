import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { InfoPage } from "@/components/InfoPage";

const INTRO = `Send us news tips, corrections and feedback. We read every message.`;
const EMAIL = siteConfig.contactEmail;

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Contact ${siteConfig.name}: news tips, corrections and feedback. Email ${EMAIL}.`,
  alternates: { canonical: "/contact" },
  openGraph: { type: "website", title: `Contact Us | ${siteConfig.name}`, description: INTRO },
};

/** mailto: link with a ready subject line. */
const mail = (subject: string) => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`;

export default function ContactPage() {
  return (
    <InfoPage
      path="/contact"
      title="Contact Us"
      intro={INTRO}
      schemaType="ContactPage"
      updated="2026-12-19"
      lead={
        <div className="rounded-lg border border-stone-200 bg-white p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Email the newsroom</p>
          <a
            href={`mailto:${EMAIL}`}
            className="mt-1 inline-block font-display text-lg font-bold [overflow-wrap:anywhere] text-brand-700 underline decoration-brand-200 underline-offset-4 hover:decoration-brand-600 sm:text-2xl"
          >
            {EMAIL}
          </a>
          <p className="mt-2 text-sm text-stone-600">
            Use this address for everything below. Starting your subject line with “Tip”, “Correction” or
            “Feedback” helps us get it to the right person quickly.
          </p>
        </div>
      }
    >
      <h2>News tips</h2>
      <p>
        Seen something we should report? Tell us what happened, where and when, and how we can reach you. Photos,
        videos or documents help us check the facts.{" "}
        <a href={mail("Tip: ")}>Send a tip</a>.
      </p>
      <p>
        If you would like to stay anonymous, say so in your message. We will not publish your name or details
        without your permission.
      </p>

      <h2>Corrections</h2>
      <p>
        If you think we got something wrong, please send us the link to the story, what is incorrect and, if you
        can, a source that shows the correct information. We review every request and correct mistakes openly, as
        set out in our <Link href="/editorial-policy#corrections">corrections policy</Link>.{" "}
        <a href={mail("Correction: ")}>Request a correction</a>.
      </p>

      <h2>Feedback</h2>
      <p>
        Tell us what you like, what you would change and what you would like us to cover.{" "}
        <a href={mail("Feedback: ")}>Send feedback</a>.
      </p>

      <h2>Newsletter</h2>
      <p>
        To get our top stories by email, sign up with the form at the bottom of any page. You can unsubscribe at
        any time.
      </p>

      <h2>Please note</h2>
      <ul>
        <li>Please don&apos;t send passwords, bank details or identity documents by email.</li>
        <li>
          We decide what to publish independently. Sending us information doesn&apos;t mean we will publish it, and
          we don&apos;t accept payment for news coverage.
        </li>
      </ul>
    </InfoPage>
  );
}

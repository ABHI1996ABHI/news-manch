import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { InfoPage } from "@/components/InfoPage";

const INTRO = `The standards every story on ${siteConfig.name} is held to: accuracy, fairness, independence and openness about our mistakes.`;
const EMAIL = siteConfig.contactEmail;

export const metadata: Metadata = {
  title: "Editorial Policy",
  description: INTRO,
  alternates: { canonical: "/editorial-policy" },
  openGraph: { type: "website", title: `Editorial Policy | ${siteConfig.name}`, description: INTRO },
};

export default function EditorialPolicyPage() {
  return (
    <InfoPage path="/editorial-policy" title="Editorial Policy" intro={INTRO} schemaType="WebPage" updated="2026-12-19">
      <h2 id="independence">Independence</h2>
      <p>
        We decide what to cover and how to cover it on news value alone. No political party, government,
        advertiser or business partner decides what we publish, and we don&apos;t accept payment for news coverage.
        If we ever publish sponsored or paid content, it will be clearly labelled as such and kept apart from our
        reporting.
      </p>

      <h2 id="accuracy">Accuracy and fact-checking</h2>
      <p>Getting it right matters more to us than getting it first. Before a story is published:</p>
      <ul>
        <li>an editor reviews it, and checks names, numbers, dates, quotes and claims against reliable sources;</li>
        <li>we confirm important facts with more than one source wherever we can;</li>
        <li>
          we treat social media posts, viral videos and forwarded messages with care, and check where they came
          from before we report on them;
        </li>
        <li>if something can&apos;t be confirmed yet, we say so clearly rather than present it as fact.</li>
      </ul>
      <p>
        On fast-moving stories, early information can change. We update the story as we learn more and make clear
        what has changed.
      </p>

      <h2 id="sources">Sources</h2>
      <p>
        We name our sources wherever we can, so readers can judge the information for themselves, and we link to
        original documents, data and statements where they are public. We use anonymous sources only when the
        information is important to the public and the person would face real harm if named; in those cases an
        editor must know who the source is, and we explain in the story why we haven&apos;t named them. We
        don&apos;t pay sources for information.
      </p>

      <h2 id="fairness">Fairness</h2>
      <p>
        When a story makes serious claims about a person or organisation, we try to give them a fair chance to
        respond before we publish, and we include their response. We avoid sensational headlines that the story
        does not support, and we take particular care when reporting on children, victims of crime, and people in
        grief or crisis.
      </p>

      <h2 id="opinion">News and opinion</h2>
      <p>
        We keep reporting and opinion apart. Opinion pieces are published in our{" "}
        <Link href="/category/opinion">Opinion</Link> section and labelled as opinion; they are the views of the
        writer, not of {siteConfig.name}. Opinion pieces must still be based on facts.
      </p>

      <h2 id="ai">How our stories are made</h2>
      <p>
        Our stories are researched, written and edited by people. We do not use AI tools to write or edit our
        journalism. Every story carries the name of the writer responsible for it and the date it was published.
      </p>

      <h2 id="images">Photos and video</h2>
      <p>
        We do not alter photos or video in ways that change what they show. When we use images from news agencies,
        organisations or social media, we credit the source where we can. Illustrations and graphics are not
        presented as real photographs.
      </p>

      <h2 id="corrections">Corrections</h2>
      <p>
        We correct mistakes promptly and openly. When we correct a factual error, we fix the story and add a note
        explaining what was wrong and what we changed. Small fixes to spelling or grammar that don&apos;t change
        the meaning may be made without a note. If a story is seriously wrong and can&apos;t be fixed by a
        correction, we will say so rather than quietly remove it.
      </p>
      <p>
        To report an error, email <a href={`mailto:${EMAIL}?subject=${encodeURIComponent("Correction: ")}`}>{EMAIL}</a>{" "}
        with the link to the story and what you believe is wrong. We review every request.
      </p>

      <h2 id="languages">English and Hindi</h2>
      <p>
        We publish in both English and Hindi. The same standards apply in both languages, and translated or
        adapted stories are checked by an editor before they are published.
      </p>

      <h2 id="contact">Questions about this policy</h2>
      <p>
        If you have a question or concern about our journalism, write to us at{" "}
        <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. You can read more about us on our{" "}
        <Link href="/about">About</Link> page.
      </p>
    </InfoPage>
  );
}

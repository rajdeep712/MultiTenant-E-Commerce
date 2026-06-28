"use client";

interface LegalSection {
  title: string;
  paragraphs: string[];
}

const SECTIONS: LegalSection[] = [
  {
    title: "1. Acceptance of Terms",
    paragraphs: [
      "By registering as a seller on Marketly, you agree to be bound by these Terms of Service. If you do not agree to these terms, you may not use our seller platform or related services.",
      "These terms apply to all sellers, including individuals, small businesses, brands, and registered companies operating storefronts on Marketly.",
    ],
  },
  {
    title: "2. Seller Responsibilities",
    paragraphs: [
      "You are responsible for the accuracy of all product listings, pricing, inventory, and fulfillment commitments displayed in your storefront.",
      "You must comply with applicable laws, including consumer protection regulations, tax obligations, and product safety standards in every jurisdiction where you sell.",
      "You agree to respond to customer inquiries and resolve order issues in a timely and professional manner.",
    ],
  },
  {
    title: "3. Product Listings & Content",
    paragraphs: [
      "All product descriptions, images, and marketing content must be truthful and must not infringe on third-party intellectual property rights.",
      "Marketly reserves the right to remove listings that violate platform policies, contain prohibited items, or mislead customers.",
      "You grant Marketly a non-exclusive license to display your listing content for the purpose of operating the marketplace.",
    ],
  },
  {
    title: "4. Payments & Fees",
    paragraphs: [
      "Marketly may charge platform fees, payment processing fees, or other service charges as disclosed during onboarding or in your seller dashboard.",
      "Payouts are processed according to the schedule and eligibility criteria defined in your seller account settings.",
      "You are solely responsible for reporting and remitting applicable taxes on your sales revenue.",
    ],
  },
  {
    title: "5. Account Suspension & Termination",
    paragraphs: [
      "Marketly may suspend or terminate seller accounts that violate these terms, engage in fraudulent activity, or receive repeated customer complaints.",
      "You may close your seller account at any time, subject to fulfillment of outstanding orders and settlement of any amounts owed.",
      "Provisions that by their nature should survive termination — including liability limitations and dispute resolution — will remain in effect.",
    ],
  },
  {
    title: "6. Limitation of Liability",
    paragraphs: [
      "Marketly provides the platform on an \"as is\" basis and does not guarantee uninterrupted access or specific sales outcomes.",
      "To the fullest extent permitted by law, Marketly shall not be liable for indirect, incidental, or consequential damages arising from your use of the platform.",
      "Your sole remedy for dissatisfaction with the service is to discontinue use of the seller platform.",
    ],
  },
];

export function TermsContent() {
  return (
    <article className="space-y-8 pb-2">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Last updated: June 2026. These Terms of Service govern your use of
        Marketly&apos;s seller platform and related services.
      </p>
      {SECTIONS.map((section) => (
        <section key={section.title} className="space-y-3">
          <h2 className="font-display text-base tracking-tight text-foreground">
            {section.title}
          </h2>
          <div className="space-y-3">
            {section.paragraphs.map((paragraph) => (
              <p
                key={paragraph.slice(0, 40)}
                className="text-sm leading-[1.75] text-foreground/80"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </section>
      ))}
    </article>
  );
}

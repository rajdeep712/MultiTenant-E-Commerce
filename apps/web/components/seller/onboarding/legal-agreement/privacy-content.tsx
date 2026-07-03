"use client";

interface LegalSection {
  title: string;
  paragraphs: string[];
}

const SECTIONS: LegalSection[] = [
  {
    title: "1. Information We Collect",
    paragraphs: [
      "When you register as a seller, we collect business and personal information including your name, email address, phone number, business type, and verification documents.",
      "We also collect operational data such as product listings, order history, payout details, and communications with customers and support.",
    ],
  },
  {
    title: "2. How We Use Your Information",
    paragraphs: [
      "Your information is used to verify your identity, process seller onboarding, operate your storefront, and facilitate payments and order fulfillment.",
      "We may use aggregated, anonymized data to improve platform performance, detect fraud, and enhance the seller experience.",
      "We will not sell your personal information to third parties for their marketing purposes.",
    ],
  },
  {
    title: "3. Business Information Handling",
    paragraphs: [
      "Business documents submitted during onboarding — such as identity proofs, tax registrations, and bank details — are stored securely and accessed only by authorized personnel for verification purposes.",
      "Sensitive financial information is encrypted in transit and at rest. Access is restricted on a need-to-know basis.",
      "Verification documents are retained in accordance with legal and regulatory requirements and deleted when no longer necessary.",
    ],
  },
  {
    title: "4. Information Sharing",
    paragraphs: [
      "We may share information with payment processors, logistics partners, and identity verification providers strictly as needed to deliver seller services.",
      "We may disclose information when required by law, court order, or to protect the rights, property, or safety of Marketly, our users, or the public.",
      "Customer-facing storefront information — such as your store name and public contact details — is visible to buyers as part of normal marketplace operations.",
    ],
  },
  {
    title: "5. Data Security & Retention",
    paragraphs: [
      "We implement industry-standard security measures including encryption, access controls, and regular security assessments to protect your data.",
      "We retain seller account data for as long as your account is active and for a reasonable period thereafter to comply with legal obligations.",
      "You may request access to or correction of your personal information by contacting our support team.",
    ],
  },
  {
    title: "6. Your Rights",
    paragraphs: [
      "Depending on your jurisdiction, you may have the right to access, correct, delete, or restrict processing of your personal data.",
      "You may withdraw consent for optional data processing at any time, though this may limit certain platform features.",
      "To exercise your privacy rights, contact us at privacy@marketly.shop.",
    ],
  },
];

export function PrivacyContent() {
  return (
    <article className="space-y-8 pb-2">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Last updated: June 2026. This Privacy Policy describes how Marketly
        collects, uses, and protects seller information.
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

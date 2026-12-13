export type FooterLinkTarget = "home" | "shop" | "orders" | "custom";
export type FooterPage = Exclude<FooterLinkTarget, "custom">;

export interface FooterLink {
  label: string;
  target: FooterLinkTarget;
  url?: string;
}

export type FooterSocialPlatform =
  | "instagram"
  | "twitter"
  | "facebook"
  | "youtube"
  | "mail";

export interface FooterSocialLink {
  platform: FooterSocialPlatform;
  url: string;
}

export const FOOTER_TARGET_OPTIONS: {
  value: FooterLinkTarget;
  label: string;
}[] = [
  { value: "home", label: "Home" },
  { value: "shop", label: "Shop" },
  { value: "orders", label: "Orders" },
  { value: "custom", label: "Custom URL" },
];

export const FOOTER_SOCIAL_OPTIONS: {
  value: FooterSocialPlatform;
  label: string;
}[] = [
  { value: "instagram", label: "Instagram" },
  { value: "twitter", label: "Twitter / X" },
  { value: "facebook", label: "Facebook" },
  { value: "youtube", label: "YouTube" },
  { value: "mail", label: "Email" },
];

export const DEFAULT_PULSE_SHOP_LINKS: FooterLink[] = [
  { label: "All Products", target: "shop" },
  { label: "New Arrivals", target: "shop" },
  { label: "Best Sellers", target: "shop" },
  { label: "Sale Offers", target: "shop" },
];

export const DEFAULT_PULSE_HELP_LINKS: FooterLink[] = [
  { label: "FAQ", target: "home" },
  { label: "Shipping & Returns", target: "home" },
  { label: "Track Order", target: "orders" },
  { label: "Contact Us", target: "custom", url: "mailto:support@pulsestore.com" },
];

export const DEFAULT_PULSE_SOCIAL_LINKS: FooterSocialLink[] = [
  { platform: "instagram", url: "#" },
  { platform: "twitter", url: "#" },
  { platform: "facebook", url: "#" },
  { platform: "youtube", url: "#" },
];

export const DEFAULT_AETHER_EXPLORER_LINKS: FooterLink[] = [
  { label: "Home Portfolio", target: "home" },
  { label: "Catalog Shop", target: "shop" },
  { label: "Order Tracker", target: "orders" },
];

export const DEFAULT_AETHER_CATEGORY_LINKS: FooterLink[] = [
  { label: "Minimalist Fashion", target: "shop" },
  { label: "Exposed Electronics", target: "shop" },
  { label: "Slow-Dried Furniture", target: "shop" },
  { label: "Botanical Skincare", target: "shop" },
];

export const DEFAULT_AETHER_LEGAL_LINKS: FooterLink[] = [
  { label: "Terms of Use", target: "custom", url: "#terms" },
  { label: "Privacy Charter", target: "custom", url: "#privacy" },
  { label: "Cookie Balance", target: "custom", url: "#cookies" },
];

export const DEFAULT_AETHER_SOCIAL_LINKS: FooterSocialLink[] = [
  { platform: "instagram", url: "#instagram" },
  { platform: "twitter", url: "#twitter" },
  { platform: "mail", url: "mailto:concierge@marketly-aether.com" },
];

const TARGETS = new Set<string>(["home", "shop", "orders", "custom"]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object";

const cloneLinks = (links: readonly FooterLink[]): FooterLink[] =>
  links.map((link) => ({ ...link }));

const cloneSocials = (links: readonly FooterSocialLink[]): FooterSocialLink[] =>
  links.map((link) => ({ ...link }));

export function normalizeFooterLinks(
  value: unknown,
  fallback: readonly FooterLink[],
): FooterLink[] {
  if (!Array.isArray(value)) return cloneLinks(fallback);

  const links: FooterLink[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) continue;
    const label = typeof raw.label === "string" ? raw.label.trim() : "";
    const target =
      typeof raw.target === "string" && TARGETS.has(raw.target)
        ? (raw.target as FooterLinkTarget)
        : "home";
    const url = typeof raw.url === "string" ? raw.url.trim() : "";
    if (!label) continue;
    links.push(
      target === "custom" ? { label, target, url } : { label, target },
    );
  }

  return links;
}

export function normalizeSocialLinks(
  value: unknown,
  fallback: readonly FooterSocialLink[],
): FooterSocialLink[] {
  if (!Array.isArray(value)) return cloneSocials(fallback);
  const platforms = new Set<string>(FOOTER_SOCIAL_OPTIONS.map((item) => item.value));

  const links: FooterSocialLink[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) continue;
    const platform =
      typeof raw.platform === "string" && platforms.has(raw.platform)
        ? (raw.platform as FooterSocialPlatform)
        : null;
    const url = typeof raw.url === "string" ? raw.url.trim() : "";
    if (!platform) continue;
    links.push({ platform, url });
  }

  return links;
}

export const isExternalFooterUrl = (url: string): boolean =>
  /^https?:\/\//i.test(url);

export const footerLinkHref = (link: FooterLink): string =>
  link.target === "custom" ? link.url ?? "" : "";

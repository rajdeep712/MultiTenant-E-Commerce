import { createHash } from "node:crypto";

export const EMBEDDING_DOCUMENT_PREFIX = "search_document:";
export const EMBEDDING_QUERY_PREFIX = "search_query:";
export const EMBEDDING_DIMENSIONS = 768;
export const EMBEDDING_TEMPLATE_VERSION = "search-embed-v1";

const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "in",
  "is",
  "it",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);

const WOOD_FORMS = ["wood", "wooden", "timber", "lakdi", "lakri"];

const TERM_GROUPS: Array<{ terms: string[]; broaden?: string[][] }> = [
  { terms: WOOD_FORMS },
  {
    terms: [
      "sheesham",
      "seesham",
      "sisham",
      "shisham",
      "shisham wood",
      "rosewood",
    ],
    broaden: [WOOD_FORMS],
  },
  { terms: ["bed", "beds", "cot", "cots", "palang", "charpai"] },
  { terms: ["sofa", "sofas", "couch", "settee"] },
  { terms: ["wardrobe", "wardrobes", "almirah", "almari", "closet"] },
  { terms: ["storage", "storing", "store", "stores", "organizer", "organiser"] },
  { terms: ["table", "tables", "desk", "desks"] },
  { terms: ["chair", "chairs", "seat", "seats", "seating"] },
  { terms: ["fridge", "fridges", "refrigerator", "refrigerators", "refrigirator"] },
  { terms: ["tv", "television", "televisions"] },
  { terms: ["ac", "air conditioner", "air conditioners", "airconditioner"] },
  { terms: ["mattress", "mattresses", "gadda"] },
  { terms: ["curtain", "curtains", "parda", "pardah"] },
  { terms: ["dining", "dinner"] },
  { terms: ["queen", "queens"] },
  { terms: ["king", "kings"] },
  { terms: ["single", "singles"] },
  { terms: ["double", "doubles"] },
  { terms: ["steel", "stainless"] },
  { terms: ["plastic", "acrylic"] },
  { terms: ["cotton", "coton"] },
  { terms: ["leather", "recliner", "recliners"] },
  { terms: ["office", "study"] },
  { terms: ["kitchen", "kitchenware"] },
  { terms: ["fan", "fans"] },
  { terms: ["cooler", "air cooler", "aircooler"] },
  { terms: ["washing machine", "washer"] },
  { terms: ["microwave", "oven", "otg"] },
];

const cleanWhitespace = (value: string): string =>
  value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();

export const truncateText = (value: string, maxChars: number): string => {
  const cleaned = cleanWhitespace(value);
  if (cleaned.length <= maxChars) return cleaned;
  const sliced = cleaned.slice(0, maxChars);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > maxChars * 0.8 ? sliced.slice(0, lastSpace) : sliced).trimEnd()}...`;
};

export const normalizeSearchText = (value: string): string =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const containsTerm = (haystack: string, term: string): boolean => {
  const normalizedTerm = normalizeSearchText(term);
  if (!normalizedTerm) return false;
  return new RegExp(`(?:^| )${escapeRegex(normalizedTerm)}(?: |$)`).test(
    haystack,
  );
};

const addDictionaryTerms = (
  haystack: string,
  add: (term: string) => void,
): void => {
  for (const group of TERM_GROUPS) {
    if (!group.terms.some((term) => containsTerm(haystack, term))) continue;
    for (const term of group.terms) add(term);
    for (const broadGroup of group.broaden ?? []) {
      for (const term of broadGroup) add(term);
    }
  }
};

export const expandSearchTerms = (query: string): string[] => {
  const normalized = normalizeSearchText(query);
  const terms: string[] = [];
  const seen = new Set<string>();
  const add = (term: string) => {
    const cleaned = normalizeSearchText(term);
    if (!cleaned || seen.has(cleaned)) return;
    seen.add(cleaned);
    terms.push(cleaned);
  };

  for (const token of normalized.split(" ")) {
    if (token && !STOPWORDS.has(token)) add(token);
  }
  addDictionaryTerms(normalized, add);
  return terms;
};

export const buildFallbackSearchTokens = (query: string): string[] => {
  const tokens = new Set<string>();
  for (const term of expandSearchTerms(query)) {
    for (const token of term.split(" ")) {
      if (token.length >= 2 && !STOPWORDS.has(token)) tokens.add(token);
    }
  }
  return [...tokens].slice(0, 24);
};

export const flattenSpecifications = (
  value: unknown,
  prefix = "",
  depth = 0,
  output: string[] = [],
): string[] => {
  if (output.length >= 80 || depth > 5 || value === null || value === undefined) {
    return output;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      flattenSpecifications(item, prefix, depth + 1, output);
      if (output.length >= 80) break;
    }
    return output;
  }

  if (typeof value === "object") {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (output.length >= 80) break;
      if (/^(image|images|imageurl|url|logo|icon|thumbnail)$/i.test(key)) {
        continue;
      }
      const label = cleanWhitespace(key);
      if (nested && typeof nested === "object") {
        flattenSpecifications(nested, prefix ? `${prefix} ${label}` : label, depth + 1, output);
      } else if (typeof nested === "string" || typeof nested === "number" || typeof nested === "boolean") {
        const text = cleanWhitespace(String(nested));
        if (!text) continue;
        const displayPrefix = prefix ? `${prefix} ${label}` : label;
        output.push(`${displayPrefix}: ${truncateText(text, 180)}`);
      }
    }
    return output;
  }

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    const text = cleanWhitespace(String(value));
    if (text) output.push(truncateText(text, 180));
  }
  return output;
};

export interface SearchContentVariant {
  name?: string | null;
  variantType?: string | null;
  variantValue?: string | null;
  sku?: string | null;
  sizeSkus?: Array<string | null>;
  specifications?: unknown;
}

export interface SearchContentInput {
  title: string;
  brand: string;
  categoryName: string;
  tags: string[];
  description?: string | null;
  variants: SearchContentVariant[];
}

export interface SearchEnrichedContent {
  searchKeywords: string[];
  variantValues: string[];
  skus: string[];
  variantText: string;
  descriptionText: string;
  embeddingText: string;
  embeddingInput: string;
  contentHash: string;
}

export const getEmbeddingModelId = (): string =>
  (process.env.LMSTUDIO_EMBEDDING_MODEL ?? "text-embedding-nomic-embed-text-v1.5").trim();

export const getEmbeddingQuantization = (): string =>
  (process.env.LMSTUDIO_EMBEDDING_QUANTIZATION ?? "q4_k_m")
    .trim()
    .toLowerCase();

export const getEmbeddingVersion = (): string =>
  `${getEmbeddingModelId()}:${EMBEDDING_DIMENSIONS}:${getEmbeddingQuantization()}:${EMBEDDING_TEMPLATE_VERSION}`;

const getEmbeddingMaxChars = (): number => {
  const parsed = Number(process.env.EMBEDDING_MAX_CHARS ?? 5000);
  return Number.isFinite(parsed) && parsed >= 500 ? Math.floor(parsed) : 5000;
};

export const buildDocumentEmbeddingInput = (embeddingText: string): string =>
  `${EMBEDDING_DOCUMENT_PREFIX} ${embeddingText}`;

export const buildQueryEmbeddingInput = (query: string): string =>
  `${EMBEDDING_QUERY_PREFIX} ${truncateText(query, 600)}`;

export const computeEmbeddingHash = (embeddingInput: string): string =>
  createHash("sha256")
    .update(`${getEmbeddingVersion()}\n${embeddingInput}`)
    .digest("hex");

export const enrichSearchContent = (
  input: SearchContentInput,
): SearchEnrichedContent => {
  const uniqueLabels: string[] = [];
  const specLines: string[] = [];
  const skuSet = new Set<string>();
  const variantValueSet = new Set<string>();

  for (const variant of input.variants) {
    const labelParts: string[] = [];
    if (variant.variantType?.trim() && variant.variantValue?.trim()) {
      labelParts.push(
        `${variant.variantType.trim()}: ${variant.variantValue.trim()}`,
      );
    } else if (variant.variantValue?.trim()) {
      labelParts.push(variant.variantValue.trim());
    } else if (variant.name?.trim()) {
      labelParts.push(variant.name.trim());
    }
    if (labelParts.length > 0) uniqueLabels.push(labelParts.join(" "));
    if (variant.variantType?.trim() && !variant.variantValue?.trim()) {
      uniqueLabels.push(variant.variantType.trim());
    }
    if (variant.variantValue?.trim()) variantValueSet.add(variant.variantValue.trim());
    if (variant.sku?.trim()) skuSet.add(variant.sku.trim());
    for (const sizeSku of variant.sizeSkus ?? []) {
      if (sizeSku?.trim()) skuSet.add(sizeSku.trim());
    }
    if (variant.specifications) {
      specLines.push(...flattenSpecifications(variant.specifications));
    }
  }

  const variantLabels = [...new Set(uniqueLabels)];
  const uniqueSpecs = [...new Set(specLines)];
  const variantText = truncateText(
    [variantLabels.join(" | "), uniqueSpecs.join(" | ")].filter(Boolean).join(" | "),
    4000,
  );
  const descriptionText = truncateText(
    input.description ? cleanWhitespace(input.description) : "",
    2500,
  );

  const keywordSet = new Set<string>();
  const keywordCount = { value: 0 };
  const addKeyword = (term: string) => {
    if (keywordCount.value >= 260) return;
    const normalized = normalizeSearchText(term);
    if (!normalized || normalized.length < 2 || STOPWORDS.has(normalized)) return;
    if (keywordSet.has(normalized)) return;
    keywordSet.add(normalized);
    keywordCount.value += 1;
  };
  const addTokens = (value: string) => {
    for (const token of normalizeSearchText(value).split(" ")) {
      if (token.length >= 2 && !STOPWORDS.has(token)) addKeyword(token);
    }
  };

  addTokens(input.title);
  addTokens(input.brand);
  addTokens(input.categoryName);
  for (const tag of input.tags) addTokens(tag);
  for (const label of variantLabels) addTokens(label);
  for (const value of variantValueSet) addTokens(value);

  const dictionaryHaystack = normalizeSearchText(
    [
      input.title,
      input.brand,
      input.categoryName,
      input.tags.join(" "),
      variantLabels.join(" "),
    ].join(" "),
  );
  addDictionaryTerms(dictionaryHaystack, addKeyword);

  const embeddingSections = [
    `Title: ${cleanWhitespace(input.title)}`,
    `Brand: ${cleanWhitespace(input.brand)}`,
    `Category: ${cleanWhitespace(input.categoryName)}`,
    input.tags.length > 0
      ? `Tags: ${input.tags.map((tag) => cleanWhitespace(tag)).filter(Boolean).join(", ")}`
      : "",
    variantLabels.length > 0
      ? `Variants: ${truncateText(variantLabels.join(" | "), 1200)}`
      : "",
    uniqueSpecs.length > 0
      ? `Specifications: ${truncateText(uniqueSpecs.join(" | "), 2200)}`
      : "",
    descriptionText ? `Description: ${descriptionText}` : "",
  ].filter(Boolean);

  const embeddingText = truncateText(
    embeddingSections.join("\n"),
    getEmbeddingMaxChars(),
  );
  const embeddingInput = buildDocumentEmbeddingInput(embeddingText);

  return {
    searchKeywords: [...keywordSet],
    variantValues: [...variantValueSet],
    skus: [...skuSet],
    variantText,
    descriptionText,
    embeddingText,
    embeddingInput,
    contentHash: computeEmbeddingHash(embeddingInput),
  };
};

export const encodeEmbedding = (vector: number[]): Uint8Array => {
  const buffer = new ArrayBuffer(vector.length * 4);
  const view = new DataView(buffer);
  for (let index = 0; index < vector.length; index += 1) {
    view.setFloat32(index * 4, vector[index], true);
  }
  return new Uint8Array(buffer);
};

export const decodeEmbedding = (bytes: Uint8Array): number[] => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const length = Math.floor(bytes.byteLength / 4);
  const vector = new Array<number>(length);
  for (let index = 0; index < length; index += 1) {
    vector[index] = view.getFloat32(index * 4, true);
  }
  return vector;
};

export const stringArraysEqual = (
  left: string[],
  right: string[],
): boolean => {
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
};

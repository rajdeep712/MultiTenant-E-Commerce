import prisma from "../db/prisma.js";
import {
  PRODUCTS_V2_COLLECTION,
  typesenseClient,
} from "../lib/typesense.js";
import {
  embedDocumentTexts,
  embedQueryTextUncached,
} from "./search/embedding.service.js";
import {
  DASHBOARD_PAGE_DOCS,
  buildDashboardPageEmbeddingText,
  type DashboardPageDoc,
} from "./search/dashboardPages.js";
import { normalizeSearchText } from "./search/searchContent.js";

export type DashboardSearchIntent = "pages_only" | "entities_only" | "both";
export type DashboardSearchResultType =
  | "page"
  | "product"
  | "order"
  | "customer";

export interface DashboardSearchResult {
  type: DashboardSearchResultType;
  id: string;
  title: string;
  subtitle: string;
  path: string;
  score: number;
}

export interface DashboardSearchResponse {
  intent: DashboardSearchIntent;
  results: DashboardSearchResult[];
}

export interface DashboardPageSearchResponse extends DashboardSearchResponse {
  shouldSearchEntities: boolean;
}

export interface DashboardEntitySearchResponse {
  results: DashboardSearchResult[];
}

const MAX_DASHBOARD_RESULTS = 5;
const MIN_PAGE_RESULTS = 2;
const MAX_ENTITY_RESULTS = 3;

const QUERY_FILLER_WORDS = new Set([
  "a",
  "add",
  "an",
  "and",
  "are",
  "can",
  "create",
  "do",
  "does",
  "edit",
  "find",
  "for",
  "from",
  "go",
  "how",
  "i",
  "in",
  "is",
  "me",
  "my",
  "navigate",
  "need",
  "of",
  "on",
  "open",
  "or",
  "please",
  "show",
  "the",
  "to",
  "update",
  "view",
  "want",
  "where",
  "with",
]);

const DASHBOARD_PAGE_TERM_PATTERNS = [
  /\banalys[ie]s\b/i,
  /\banalytics\b/i,
  /\breports?\b/i,
  /\bpayouts?\b/i,
  /\bsettlements?\b/i,
  /\bverification\b/i,
  /\bocr\b/i,
  /\brisk\b/i,
  /\bsize charts?\b/i,
  /\bimport\b/i,
  /\bexport\b/i,
  /\bannouncements?\b/i,
  /\btemplates?\b/i,
  /\bhomepage\b/i,
  /\bredesign\b/i,
  /\bsettings?\b/i,
  /\bappearance\b/i,
  /\bnotifications?\b/i,
  /\btax(?:es)?\b/i,
  /\bshipping zones?\b/i,
  /\brates?\b/i,
];

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SKU_PATTERN = /^[A-Z0-9-]{4,}$/i;
const PAGE_QUERY_PATTERN =
  /^(where|how|can i|find|show|open|go to|navigate)\b/i;

const clampScore = (value: number): number =>
  Math.round(Math.max(0, Math.min(1, value)) * 1000) / 1000;

const splitWords = (value: string): string[] =>
  normalizeSearchText(value).split(" ").filter(Boolean);

const getQueryTokens = (query: string): string[] =>
  splitWords(query).filter(
    (token) => token.length >= 2 && !QUERY_FILLER_WORDS.has(token),
  );

const detectDeterministicIntent = (
  query: string,
): DashboardSearchIntent | null => {
  if (
    /^#?\d{3,}$/.test(query) ||
    /^ORD[-_]/i.test(query) ||
    UUID_PATTERN.test(query) ||
    (SKU_PATTERN.test(query) && /\d/.test(query)) ||
    query.includes("@") ||
    /\d{6,}/.test(query)
  ) {
    return "entities_only";
  }

  if (
    PAGE_QUERY_PATTERN.test(query) ||
    DASHBOARD_PAGE_TERM_PATTERNS.some((pattern) => pattern.test(query))
  ) {
    return "pages_only";
  }

  return null;
};

interface PageLexicalEntry {
  doc: DashboardPageDoc;
  titleTokens: Set<string>;
  keywordTokens: Set<string>;
  descriptionTokens: Set<string>;
  groupTokens: Set<string>;
  phraseTexts: string[];
}

const pageEntries: PageLexicalEntry[] = DASHBOARD_PAGE_DOCS.map((doc) => {
  const titleText = normalizeSearchText(doc.title);
  const groupText = normalizeSearchText(doc.group);
  const descriptionText = normalizeSearchText(doc.description);
  const keywordTexts = doc.keywords.map((keyword) =>
    normalizeSearchText(keyword),
  );
  return {
    doc,
    titleTokens: new Set(splitWords(doc.title)),
    keywordTokens: new Set(doc.keywords.flatMap(splitWords)),
    descriptionTokens: new Set(splitWords(doc.description)),
    groupTokens: new Set(splitWords(doc.group)),
    phraseTexts: [
      titleText,
      groupText,
      descriptionText,
      ...keywordTexts,
    ],
  };
});

const scorePageLexically = (
  query: string,
  entry: PageLexicalEntry,
): number => {
  const tokens = getQueryTokens(query);
  if (tokens.length === 0) return 0;

  let total = 0;
  for (const token of tokens) {
    if (entry.titleTokens.has(token)) total += 1;
    else if (entry.keywordTokens.has(token)) total += 0.72;
    else if (entry.descriptionTokens.has(token)) total += 0.55;
    else if (entry.groupTokens.has(token)) total += 0.35;
  }

  const coverage = total / tokens.length;
  const coreQuery = tokens.join(" ");
  const phraseMatch =
    tokens.length >= 2 &&
    entry.phraseTexts.some((text) => ` ${text} `.includes(` ${coreQuery} `));

  return clampScore(coverage + (phraseMatch ? 0.18 : 0));
};

const toPageResult = (
  doc: DashboardPageDoc,
  score: number,
): DashboardSearchResult => ({
  type: "page",
  id: doc.id,
  title: doc.title,
  subtitle: doc.description,
  path: doc.path,
  score: clampScore(score),
});

type PageVectorIndex = Map<string, number[]>;

let pageVectorIndex: PageVectorIndex | null = null;
let pageVectorIndexPromise: Promise<PageVectorIndex | null> | null = null;

const loadPageVectorIndex = async (): Promise<PageVectorIndex | null> => {
  if (pageVectorIndex) return pageVectorIndex;
  if (!pageVectorIndexPromise) {
    pageVectorIndexPromise = (
      async () => {
        const vectors = await embedDocumentTexts(
          DASHBOARD_PAGE_DOCS.map(buildDashboardPageEmbeddingText),
        );
        if (vectors.length !== DASHBOARD_PAGE_DOCS.length) {
          throw new Error(
            `Expected ${DASHBOARD_PAGE_DOCS.length} page embeddings, received ${vectors.length}.`,
          );
        }
        const index: PageVectorIndex = new Map();
        DASHBOARD_PAGE_DOCS.forEach((doc, position) => {
          index.set(doc.id, vectors[position]);
        });
        pageVectorIndex = index;
        return index;
      }
    )()
      .catch((error) => {
        console.warn(
          "Dashboard page embeddings unavailable; using lexical page search:",
          error instanceof Error ? error.message : error,
        );
        return null;
      })
      .finally(() => {
        pageVectorIndexPromise = null;
      });
  }
  return pageVectorIndexPromise;
};

const cosineSimilarity = (left: number[], right: number[]): number => {
  if (left.length === 0 || left.length !== right.length) return 0;
  let dot = 0;
  let leftNorm = 0;
  let rightNorm = 0;
  for (let index = 0; index < left.length; index += 1) {
    const leftValue = left[index];
    const rightValue = right[index];
    dot += leftValue * rightValue;
    leftNorm += leftValue * leftValue;
    rightNorm += rightValue * rightValue;
  }
  if (leftNorm === 0 || rightNorm === 0) return 0;
  return clampScore(dot / (Math.sqrt(leftNorm) * Math.sqrt(rightNorm)));
};

interface ScoredPages {
  semantic: boolean;
  topScore: number;
  pages: DashboardSearchResult[];
}

const scorePagesForQuery = async (
  query: string,
): Promise<ScoredPages> => {
  const lexicalScores = new Map(
    pageEntries.map((entry) => [
      entry.doc.id,
      scorePageLexically(query, entry),
    ]),
  );
  const lexicalTopScore = Math.max(0, ...lexicalScores.values());
  const [vectors, queryVector] = await Promise.all([
    loadPageVectorIndex(),
    embedQueryTextUncached(query),
  ]);

  if (vectors && queryVector) {
    const scored = pageEntries
      .map((entry) => {
        const pageVector = vectors.get(entry.doc.id);
        const semanticScore = pageVector
          ? cosineSimilarity(queryVector, pageVector)
          : 0;
        const lexicalScore = lexicalScores.get(entry.doc.id) ?? 0;
        return {
          entry,
          score: clampScore(semanticScore + lexicalScore * 0.05),
        };
      })
      .sort((left, right) => right.score - left.score);

    return {
      semantic: true,
      topScore: scored[0]?.score ?? 0,
      pages: scored.map(({ entry, score }) => toPageResult(entry.doc, score)),
    };
  }

  const lexicalPages = pageEntries
    .map((entry) => ({
      entry,
      score: lexicalScores.get(entry.doc.id) ?? 0,
    }))
    .sort((left, right) => right.score - left.score)
    .map(({ entry, score }) => toPageResult(entry.doc, score));

  return {
    semantic: false,
    topScore: lexicalTopScore,
    pages: lexicalPages,
  };
};

const toFiniteNumber = (value: unknown): number | null => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const formatRupees = (value: number): string =>
  `₹${Math.max(0, value).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

interface TypesenseProductHit {
  document?: Record<string, unknown>;
  text_match_info?: {
    score?: string | number;
    tokens_matched?: string | number;
  };
}

const searchProducts = async (
  query: string,
  storeId: string,
): Promise<DashboardSearchResult[]> => {
  try {
    const response = await typesenseClient
      .collections(PRODUCTS_V2_COLLECTION)
      .documents()
      .search({
        q: query,
        query_by: "title,skus,brand,categoryName,tags",
        filter_by: `storeId:=${storeId}`,
        per_page: 5,
        prefix: true,
        include_fields: "id,title,brand,minPrice,maxPrice,skus",
      });
    const allHits = ((response as unknown as {
      hits?: TypesenseProductHit[];
    }).hits ?? []);
    const queryTokenCount = Math.max(
      1,
      normalizeSearchText(query).split(" ").filter(Boolean).length,
    );
    const hits = allHits.filter((hit) => {
      const matchedTokens = toFiniteNumber(
        hit.text_match_info?.tokens_matched,
      );
      if (matchedTokens === null) return true;
      return matchedTokens / queryTokenCount >= 0.5;
    });
    if (hits.length === 0) return [];

    const rawScores = hits.map((hit) =>
      Math.max(0, toFiniteNumber(hit.text_match_info?.score) ?? 0),
    );
    const maxRawScore = Math.max(0, ...rawScores);

    return hits.flatMap((hit, position) => {
      const document = hit.document ?? {};
      const id = typeof document.id === "string" ? document.id.trim() : "";
      if (!id) return [];

      const title =
        typeof document.title === "string" && document.title.trim()
          ? document.title.trim()
          : "Product";
      const brand =
        typeof document.brand === "string" ? document.brand.trim() : "";
      const minPrice = toFiniteNumber(document.minPrice);
      const skus = Array.isArray(document.skus)
        ? document.skus
            .map((sku) => String(sku ?? "").trim())
            .filter(Boolean)
        : [];
      const subtitle = [
        brand,
        minPrice !== null ? formatRupees(minPrice) : "",
        skus[0] ?? "",
      ]
        .filter(Boolean)
        .join(" • ");
      const rawScore = rawScores[position] ?? 0;
      const normalizedRank =
        maxRawScore > 0
          ? Math.log1p(rawScore) / Math.log1p(maxRawScore)
          : Math.max(0, 1 - position * 0.1);

      return [
        {
          type: "product" as const,
          id,
          title,
          subtitle,
          path: `/products?highlight=${encodeURIComponent(id)}`,
          score: clampScore(0.55 + 0.35 * normalizedRank),
        },
      ];
    });
  } catch (error) {
    console.warn(
      "Dashboard product search unavailable:",
      errorMessage(error),
    );
    return [];
  }
};

const searchOrders = async (
  query: string,
  storeId: string,
): Promise<DashboardSearchResult[]> => {
  try {
    const searchText = query.trim();
    const cleanQuery = searchText.replace(/^#+\s*/, "").trim() || searchText;
    const orders = await prisma.order.findMany({
      where: {
        storeId,
        OR: [
          {
            orderNumber: { contains: cleanQuery, mode: "insensitive" },
          },
          {
            buyer: {
              OR: [
                { name: { contains: searchText, mode: "insensitive" } },
                { email: { contains: searchText, mode: "insensitive" } },
                { phone: { contains: searchText, mode: "insensitive" } },
              ],
            },
          },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        totalAmount: true,
        buyer: { select: { name: true } },
      },
    });

    const cleanLower = cleanQuery.toLowerCase();
    const searchLower = searchText.toLowerCase();

    return orders.map((order) => {
      const orderNumberLower = order.orderNumber.toLowerCase();
      const exactOrPrefix =
        orderNumberLower === cleanLower ||
        orderNumberLower === searchLower ||
        orderNumberLower.startsWith(cleanLower) ||
        orderNumberLower.startsWith(searchLower);
      const orderNumberMatch =
        exactOrPrefix ||
        orderNumberLower.includes(cleanLower) ||
        orderNumberLower.includes(searchLower);
      const score = exactOrPrefix ? 0.95 : orderNumberMatch ? 0.85 : 0.7;
      const totalAmount = toFiniteNumber(order.totalAmount) ?? 0;
      const buyerName = order.buyer?.name?.trim() || "Customer";

      return {
        type: "order" as const,
        id: order.id,
        title: `#${order.orderNumber}`,
        subtitle: `${buyerName} • ${order.status} • ${formatRupees(totalAmount)}`,
        path: `/orders/${order.id}`,
        score,
      };
    });
  } catch (error) {
    console.warn("Dashboard order search unavailable:", errorMessage(error));
    return [];
  }
};

const searchCustomers = async (
  query: string,
  storeId: string,
): Promise<DashboardSearchResult[]> => {
  try {
    const searchText = query.trim();
    const users = await prisma.user.findMany({
      where: {
        orders: { some: { storeId } },
        OR: [
          { name: { contains: searchText, mode: "insensitive" } },
          { email: { contains: searchText, mode: "insensitive" } },
          { phone: { contains: searchText, mode: "insensitive" } },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
      },
    });

    const needle = searchText.toLowerCase();

    return users.map((user) => {
      const fields = [user.name, user.email, user.phone]
        .map((value) => value?.trim().toLowerCase() ?? "")
        .filter(Boolean);
      const exactOrPrefix = fields.some(
        (value) => value === needle || value.startsWith(needle),
      );
      return {
        type: "customer" as const,
        id: user.id,
        title: user.name,
        subtitle: user.email || user.phone || "",
        path: `/customers/${user.id}`,
        score: exactOrPrefix ? 0.88 : 0.68,
      };
    });
  } catch (error) {
    console.warn("Dashboard customer search unavailable:", errorMessage(error));
    return [];
  }
};

interface DashboardSearchPlan {
  intent: DashboardSearchIntent;
  shouldSearchEntities: boolean;
  pageResults: DashboardSearchResult[];
}

const buildDashboardSearchPlan = async (
  query: string,
): Promise<DashboardSearchPlan> => {
  const deterministicIntent = detectDeterministicIntent(query);
  const scoredPages = await scorePagesForQuery(query);
  let intent: DashboardSearchIntent;

  if (deterministicIntent) {
    intent = deterministicIntent;
  } else if (scoredPages.semantic) {
    const wordCount = query.split(/\s+/).filter(Boolean).length;
    if (scoredPages.topScore >= 0.72 && wordCount >= 2) {
      intent = "pages_only";
    } else if (scoredPages.topScore < 0.55) {
      intent = "entities_only";
    } else {
      intent = "both";
    }
  } else if (scoredPages.topScore >= 0.75) {
    intent = "pages_only";
  } else if (scoredPages.topScore <= 0) {
    intent = "entities_only";
  } else {
    intent = "both";
  }

  return {
    intent,
    shouldSearchEntities: intent !== "pages_only",
    pageResults: scoredPages.pages.slice(0, MAX_DASHBOARD_RESULTS),
  };
};

const selectDashboardResults = (
  pageResults: DashboardSearchResult[],
  entityResults: DashboardSearchResult[],
): DashboardSearchResult[] => {
  const sortedPages = [...pageResults].sort(
    (left, right) => right.score - left.score,
  );
  const sortedEntities = [...entityResults].sort(
    (left, right) => right.score - left.score,
  );
  const entityTake = Math.min(MAX_ENTITY_RESULTS, sortedEntities.length);
  const pageTarget = Math.max(
    MIN_PAGE_RESULTS,
    MAX_DASHBOARD_RESULTS - entityTake,
  );
  const selectedPages = sortedPages.slice(0, pageTarget);
  const remainingSlots = Math.max(
    0,
    MAX_DASHBOARD_RESULTS - selectedPages.length,
  );
  const selectedEntities = sortedEntities.slice(
    0,
    Math.min(entityTake, remainingSlots),
  );
  const leftoverSlots = Math.max(
    0,
    MAX_DASHBOARD_RESULTS -
      selectedPages.length -
      selectedEntities.length,
  );
  const extraEntitySlots = Math.min(
    leftoverSlots,
    MAX_ENTITY_RESULTS - selectedEntities.length,
  );
  const extraEntities = sortedEntities.slice(
    selectedEntities.length,
    selectedEntities.length + extraEntitySlots,
  );

  return [...selectedPages, ...selectedEntities, ...extraEntities].sort(
    (left, right) => right.score - left.score,
  );
};

export const searchDashboardPages = async (
  query: string,
): Promise<DashboardPageSearchResponse> => {
  const plan = await buildDashboardSearchPlan(query.trim());
  return {
    intent: plan.intent,
    shouldSearchEntities: plan.shouldSearchEntities,
    results: plan.pageResults,
  };
};

export const searchDashboardEntities = async (
  query: string,
  storeId: string,
): Promise<DashboardEntitySearchResponse> => {
  const trimmedQuery = query.trim();
  const [products, orders, customers] = await Promise.all([
    searchProducts(trimmedQuery, storeId),
    searchOrders(trimmedQuery, storeId),
    searchCustomers(trimmedQuery, storeId),
  ]);

  return {
    results: [...products, ...orders, ...customers]
      .sort((left, right) => right.score - left.score)
      .slice(0, MAX_ENTITY_RESULTS),
  };
};

export const searchDashboard = async (
  query: string,
  storeId: string,
): Promise<DashboardSearchResponse> => {
  const trimmedQuery = query.trim();
  const plan = await buildDashboardSearchPlan(trimmedQuery);

  if (!plan.shouldSearchEntities) {
    return {
      intent: plan.intent,
      results: selectDashboardResults(plan.pageResults, []),
    };
  }

  const entityResponse = await searchDashboardEntities(trimmedQuery, storeId);
  return {
    intent: plan.intent,
    results: selectDashboardResults(plan.pageResults, entityResponse.results),
  };
};

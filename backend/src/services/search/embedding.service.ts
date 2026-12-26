import { cacheGetJson, cacheKey, cacheSetJson } from "../../lib/cache.js";
import {
  EMBEDDING_DIMENSIONS,
  buildDocumentEmbeddingInput,
  buildQueryEmbeddingInput,
  getEmbeddingModelId,
  getEmbeddingVersion,
  normalizeSearchText,
} from "./searchContent.js";

const getBaseUrl = (): string =>
  (process.env.LMSTUDIO_BASE_URL ?? "http://127.0.0.1:1234/v1").replace(/\/+$/, "");

const getApiKey = (): string | undefined =>
  process.env.LMSTUDIO_API_KEY?.trim() || undefined;

const getPositiveNumber = (
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
): number => {
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(Math.max(value, min), max);
};

const getDocumentTimeoutMs = (): number =>
  getPositiveNumber(process.env.EMBEDDING_TIMEOUT_MS, 45_000, 1_000, 120_000);

const getQueryTimeoutMs = (): number =>
  getPositiveNumber(process.env.EMBEDDING_QUERY_TIMEOUT_MS, 900, 150, 10_000);

const getBatchSize = (): number =>
  Math.floor(
    getPositiveNumber(process.env.EMBEDDING_BATCH_SIZE, 16, 1, 64),
  );

const getQueryCacheTtlSeconds = (): number =>
  Math.floor(
    getPositiveNumber(
      process.env.EMBEDDING_QUERY_CACHE_TTL_SECONDS,
      60 * 60 * 24 * 7,
      60,
      60 * 60 * 24 * 30,
    ),
  );

interface EmbeddingApiResponse {
  data?: Array<{ embedding?: unknown; index?: number }>;
  error?: { message?: string } | string;
}

const parseEmbedding = (value: unknown, index: number): number[] => {
  if (!Array.isArray(value) || value.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `LM Studio returned an invalid embedding at index ${index}; expected ${EMBEDDING_DIMENSIONS} dimensions.`,
    );
  }
  const vector = value.map((item) => Number(item));
  if (!vector.every((item) => Number.isFinite(item))) {
    throw new Error(`LM Studio returned non-finite embedding values at index ${index}.`);
  }
  return vector;
};

const requestEmbeddings = async (
  inputs: string[],
  timeoutMs: number,
): Promise<number[][]> => {
  if (inputs.length === 0) return [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const apiKey = getApiKey();
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  try {
    const response = await fetch(`${getBaseUrl()}/embeddings`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: getEmbeddingModelId(),
        input: inputs,
      }),
      signal: controller.signal,
    });

    const text = await response.text();
    let payload: EmbeddingApiResponse | null = null;
    try {
      payload = text ? (JSON.parse(text) as EmbeddingApiResponse) : null;
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const detail =
        typeof payload?.error === "string"
          ? payload.error
          : payload?.error?.message ?? text.slice(0, 300);
      throw new Error(
        `LM Studio embedding request failed with HTTP ${response.status}: ${detail}`,
      );
    }

    const data = payload?.data;
    if (!Array.isArray(data) || data.length !== inputs.length) {
      throw new Error(
        `LM Studio returned ${Array.isArray(data) ? data.length : 0} embeddings for ${inputs.length} inputs.`,
      );
    }

    const sorted = [...data].sort(
      (left, right) => (left.index ?? 0) - (right.index ?? 0),
    );
    return sorted.map((item, index) => parseEmbedding(item.embedding, index));
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`LM Studio embedding request timed out after ${timeoutMs}ms.`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
};

export const embedDocumentTexts = async (
  texts: string[],
): Promise<number[][]> => {
  if (texts.length === 0) return [];
  const prefixed = texts.map((text) =>
    text.startsWith("search_document:")
      ? text
      : buildDocumentEmbeddingInput(text),
  );
  const vectors: number[][] = [];
  const batchSize = getBatchSize();
  for (let index = 0; index < prefixed.length; index += batchSize) {
    const batch = prefixed.slice(index, index + batchSize);
    const batchVectors = await requestEmbeddings(batch, getDocumentTimeoutMs());
    vectors.push(...batchVectors);
  }
  return vectors;
};

let queryFailureCount = 0;
let queryCircuitOpenUntil = 0;

const requestQueryEmbedding = async (
  query: string,
): Promise<number[] | null> => {
  const normalized = normalizeSearchText(query);
  if (!normalized) return null;
  if (Date.now() < queryCircuitOpenUntil) return null;

  try {
    const [vector] = await requestEmbeddings(
      [buildQueryEmbeddingInput(query)],
      getQueryTimeoutMs(),
    );
    queryFailureCount = 0;
    queryCircuitOpenUntil = 0;
    return vector;
  } catch (error) {
    queryFailureCount += 1;
    if (queryFailureCount >= 2) {
      queryCircuitOpenUntil = Date.now() + 30_000;
    }
    if (queryFailureCount <= 2) {
      console.warn(
        "Query embedding unavailable; using keyword search:",
        error instanceof Error ? error.message : error,
      );
    }
    return null;
  }
};

export const embedQueryTextUncached = async (
  query: string,
): Promise<number[] | null> => requestQueryEmbedding(query);

export const embedQueryText = async (query: string): Promise<number[] | null> => {
  const normalized = normalizeSearchText(query);
  if (!normalized) return null;

  const cacheKeyValue = cacheKey(
    "embedding-query",
    getEmbeddingVersion(),
    normalized,
  );
  const cached = await cacheGetJson<number[]>(cacheKeyValue);
  if (
    Array.isArray(cached) &&
    cached.length === EMBEDDING_DIMENSIONS &&
    cached.every((value) => Number.isFinite(Number(value)))
  ) {
    return cached.map(Number);
  }

  const vector = await requestQueryEmbedding(query);
  if (!vector) return null;
  await cacheSetJson(cacheKeyValue, vector, getQueryCacheTtlSeconds());
  return vector;
};

export const resetQueryEmbeddingBreakerForTests = (): void => {
  queryFailureCount = 0;
  queryCircuitOpenUntil = 0;
};

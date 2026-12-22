import { Suspense } from "react";
import type { Metadata } from "next";
import { SearchPageContent } from "@/components/marketplace/search-page-content";
import { parseSearchState, serializeSearchState } from "@/lib/search-query";
import {
  fetchMarketplaceCategories,
  fetchSearchResults,
} from "@/lib/server-catalog";

export const metadata: Metadata = {
  title: "Search | Marketly",
  description:
    "Search products, brands, categories, and stores across the Marketly marketplace.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const urlParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      for (const item of value) urlParams.append(key, item);
    } else if (value !== undefined) {
      urlParams.set(key, value);
    }
  }

  const initialState = parseSearchState(urlParams);
  const [initialData, initialCategories] = await Promise.all([
    fetchSearchResults(initialState),
    fetchMarketplaceCategories(),
  ]);
  const stateKey = serializeSearchState(initialState);

  return (
    <Suspense>
      <SearchPageContent
        key={stateKey}
        initialState={initialState}
        initialData={initialData}
        initialCategories={initialCategories}
      />
    </Suspense>
  );
}

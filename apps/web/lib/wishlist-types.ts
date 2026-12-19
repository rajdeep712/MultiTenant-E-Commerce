import type { MarketplaceGroup } from "@/lib/marketplace-types";

export type WishlistIdsResponse = {
  productGroupIds: string[];
};

export type WishlistEntry = {
  productGroupId: string;
  savedAt: string;
  group: MarketplaceGroup;
};

export type WishlistResponse = {
  items: WishlistEntry[];
  total: number;
};

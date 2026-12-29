import { cacheRedis } from "../lib/cache.js";
import prisma from "../db/prisma.js";
import { effectiveSizePrices } from "../utils/sizePricing.js";

export const MAX_CART_QUANTITY = 99;
const CART_KEY_PREFIX = "marketly:v1:cart:v2:";
const VARIANT_META_PREFIX = `${CART_KEY_PREFIX}variant:`;
const CART_TTL_SECONDS = 30 * 24 * 60 * 60;
const VARIANT_META_TTL_SECONDS = 60;
const VERSION_FIELD = "__version";

export type CartScope =
  | { type: "market"; userId: string }
  | { type: "store"; storeId: string; userId: string };

export const isCartScope = (value: unknown): value is CartScope => {
  if (!value || typeof value !== "object") return false;
  const scope = value as Record<string, unknown>;
  if (scope.type === "market") {
    return typeof scope.userId === "string" && scope.userId.length > 0;
  }
  if (scope.type === "store") {
    return (
      typeof scope.storeId === "string" &&
      scope.storeId.length > 0 &&
      typeof scope.userId === "string" &&
      scope.userId.length > 0
    );
  }
  return false;
};

export interface CartCacheItem {
  variantId: string;
  sizeLabel: string;
  quantity: number;
  addedAt: number;
}

export interface CartCacheState {
  exists: boolean;
  version: number;
  items: CartCacheItem[];
}

export interface CartMutationResult {
  status: "OK" | "CART_MISSING" | "ITEM_MISSING";
  version: number;
  changed: boolean;
  state: CartCacheState;
}

export interface CartSizeInventoryMetadata {
  sizeLabel: string;
  quantity: number;
  lowStockThreshold: number;
  variantStatus: string;
  sellingPrice: number;
  actualPrice: number;
}

export interface CartVariantMetadata {
  variantId: string;
  productGroupId: string;
  name: string;
  variantValue: string | null;
  sellingPrice: number;
  actualPrice: number;
  variantStatus: string;
  returnPeriodDays: number;
  stock: number;
  sizeInventories: CartSizeInventoryMetadata[];
  variantPublishStatus: string;
  productStatus: string;
  coverImageUrl: string | null;
  group: {
    slug: string;
    title: string;
    brand: string;
    storeId: string;
    storeSlug: string;
    storeName: string;
  };
}

export interface CartLineResult {
  variantId: string;
  sizeLabel: string | null;
  quantity: number;
  maxQuantity: number;
  variantStatus: string;
  returnPeriodDays: number;
  variant: {
    name: string;
    variantValue: string | null;
    sellingPrice: number;
    actualPrice: number;
    image: string | null;
  };
  group: {
    slug: string;
    title: string;
    brand: string;
    storeId: string;
    storeSlug: string;
    storeName: string;
  };
}

export interface CartResult {
  items: CartLineResult[];
  count: number;
  subtotal: number;
}

export class CartCacheUnavailableError extends Error {
  constructor(message = "Cart cache is unavailable.") {
    super(message);
    this.name = "CartCacheUnavailableError";
  }
}

const toHttps = (url: string | null | undefined): string | null =>
  url ? url.replace(/^http:\/\//, "https://") : null;

const round2 = (n: number): number => Math.round(n * 100) / 100;

export const cartScopeDbKey = (scope: CartScope): string =>
  scope.type === "market"
    ? `market:${scope.userId}`
    : `store:${scope.storeId}:user:${scope.userId}`;

export const cartRedisKey = (scope: CartScope): string =>
  scope.type === "market"
    ? `${CART_KEY_PREFIX}user:${scope.userId}`
    : `${CART_KEY_PREFIX}store:${scope.storeId}:user:${scope.userId}`;

const variantMetadataKey = (variantId: string): string =>
  `${VARIANT_META_PREFIX}${variantId}`;

export const normalizeSizeLabel = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

export const cartCacheItemField = (
  variantId: string,
  sizeLabel?: string | null,
): string => {
  const label = normalizeSizeLabel(sizeLabel);
  return label ? `${variantId}::${encodeURIComponent(label)}` : variantId;
};

const parseCartCacheItemField = (
  field: string,
): { variantId: string; sizeLabel: string } => {
  const separator = field.indexOf("::");
  if (separator === -1) return { variantId: field, sizeLabel: "" };
  return {
    variantId: field.slice(0, separator),
    sizeLabel: normalizeSizeLabel(
      decodeURIComponent(field.slice(separator + 2)),
    ),
  };
};

export const sizeInventoryForMetadata = (
  metadata: CartVariantMetadata,
  sizeLabel: string,
): CartSizeInventoryMetadata | undefined => {
  const label = normalizeSizeLabel(sizeLabel);
  if (!label) return undefined;
  return metadata.sizeInventories.find((entry) => entry.sizeLabel === label);
};

export const availableStockForMetadata = (
  metadata: CartVariantMetadata,
  sizeLabel?: string | null,
): number => {
  const label = normalizeSizeLabel(sizeLabel);
  if (metadata.sizeInventories.length > 0) {
    const entry = sizeInventoryForMetadata(metadata, label);
    if (!entry || entry.variantStatus === "OUT_OF_STOCK") return 0;
    return Math.max(
      0,
      Math.min(
        Math.floor(entry.quantity),
        Math.floor(metadata.stock),
        MAX_CART_QUANTITY,
      ),
    );
  }
  if (label) return 0;
  return Math.max(0, Math.min(Math.floor(metadata.stock), MAX_CART_QUANTITY));
};

export const isMetadataPublished = (
  metadata: CartVariantMetadata,
): boolean =>
  metadata.variantPublishStatus === "PUBLISHED" &&
  metadata.productStatus === "PUBLISHED";

const dirtyCartKeys = new Set<string>();

export const markCartCacheDirty = (scope: CartScope): void => {
  dirtyCartKeys.add(cartRedisKey(scope));
};

const discardDirtyCartKey = async (scope: CartScope): Promise<void> => {
  const key = cartRedisKey(scope);
  if (!dirtyCartKeys.has(key)) return;
  await withRedis((redis) => redis.del(key));
  dirtyCartKeys.delete(key);
};

const withRedis = async <T>(
  operation: (redis: NonNullable<typeof cacheRedis>) => Promise<T>,
): Promise<T> => {
  if (!cacheRedis) {
    throw new CartCacheUnavailableError("Cart cache is not configured.");
  }

  try {
    return await operation(cacheRedis);
  } catch (error) {
    if (error instanceof CartCacheUnavailableError) throw error;
    throw new CartCacheUnavailableError(
      error instanceof Error ? error.message : "Redis cart operation failed.",
    );
  }
};

const ADD_SCRIPT = `
local key = KEYS[1]
local variantId = ARGV[1]
local qty = math.floor(tonumber(ARGV[2]) or 1)
local available = math.floor(tonumber(ARGV[3]) or 0)
local nowMs = tonumber(ARGV[4]) or 0
local ttl = tonumber(ARGV[5]) or 2592000
local maxQty = tonumber(ARGV[6]) or 99
if available > maxQty then available = maxQty end
if available < 1 then available = 1 end
if qty < 1 then qty = 1 end
if qty > maxQty then qty = maxQty end

local version = tonumber(redis.call('HGET', key, '__version')) or 0
local raw = redis.call('HGET', key, variantId)
local targetQty = nil
local addedAt = nil
if raw then
  local ok, decoded = pcall(cjson.decode, raw)
  if ok and type(decoded) == 'table' and tonumber(decoded.quantity) and tonumber(decoded.addedAt) then
    addedAt = tonumber(decoded.addedAt)
    targetQty = math.floor(tonumber(decoded.quantity)) + qty
  else
    raw = false
  end
end
if not raw then
  local maxAdded = 0
  local entries = redis.call('HGETALL', key)
  for i = 1, #entries, 2 do
    if entries[i] ~= '__version' then
      local ok, decoded = pcall(cjson.decode, entries[i + 1])
      if ok and type(decoded) == 'table' then
        local a = tonumber(decoded.addedAt) or 0
        if a > maxAdded then maxAdded = a end
      end
    end
  end
  addedAt = nowMs
  if addedAt <= maxAdded then addedAt = maxAdded + 1 end
  targetQty = qty
end
if targetQty > available then targetQty = available end
if targetQty < 1 then targetQty = 1 end
if targetQty > maxQty then targetQty = maxQty end
local value = '{"quantity":' .. string.format('%.0f', targetQty) .. ',"addedAt":' .. string.format('%.0f', addedAt) .. '}'
version = version + 1
redis.call('HSET', key, variantId, value)
redis.call('HSET', key, '__version', tostring(version))
redis.call('EXPIRE', key, ttl)
return {'OK', tostring(version), '1', redis.call('HGETALL', key)}
`;

const UPDATE_SCRIPT = `
local key = KEYS[1]
local variantId = ARGV[1]
local qty = math.floor(tonumber(ARGV[2]) or 0)
local available = math.floor(tonumber(ARGV[3]) or 0)
local ttl = tonumber(ARGV[4]) or 2592000
local maxQty = tonumber(ARGV[5]) or 99
if redis.call('EXISTS', key) == 0 then
  return {'CART_MISSING', '0', '0', {}}
end
local version = tonumber(redis.call('HGET', key, '__version')) or 0
local raw = redis.call('HGET', key, variantId)
if not raw then
  return {'ITEM_MISSING', tostring(version), '0', redis.call('HGETALL', key)}
end
if qty <= 0 then
  redis.call('HDEL', key, variantId)
  version = version + 1
  redis.call('HSET', key, '__version', tostring(version))
  redis.call('EXPIRE', key, ttl)
  return {'OK', tostring(version), '1', redis.call('HGETALL', key)}
end
if available > maxQty then available = maxQty end
if available < 1 then available = 1 end
if qty > maxQty then qty = maxQty end
local addedAt = 0
local ok, decoded = pcall(cjson.decode, raw)
if ok and type(decoded) == 'table' and tonumber(decoded.addedAt) then
  addedAt = tonumber(decoded.addedAt)
end
local targetQty = qty
if targetQty > available then targetQty = available end
if targetQty < 1 then targetQty = 1 end
local value = '{"quantity":' .. string.format('%.0f', targetQty) .. ',"addedAt":' .. string.format('%.0f', addedAt) .. '}'
redis.call('HSET', key, variantId, value)
version = version + 1
redis.call('HSET', key, '__version', tostring(version))
redis.call('EXPIRE', key, ttl)
return {'OK', tostring(version), '1', redis.call('HGETALL', key)}
`;

const REMOVE_SCRIPT = `
local key = KEYS[1]
local ttl = tonumber(ARGV[1]) or 2592000
local forceBump = ARGV[2] == '1'
if redis.call('EXISTS', key) == 0 then
  return {'CART_MISSING', '0', '0', {}}
end
local version = tonumber(redis.call('HGET', key, '__version')) or 0
local removed = 0
for i = 3, #ARGV do
  removed = removed + redis.call('HDEL', key, ARGV[i])
end
if removed > 0 or forceBump then
  version = version + 1
  redis.call('HSET', key, '__version', tostring(version))
  redis.call('EXPIRE', key, ttl)
  return {'OK', tostring(version), '1', redis.call('HGETALL', key)}
end
return {'OK', tostring(version), '0', redis.call('HGETALL', key)}
`;

const CLEAR_SCRIPT = `
local key = KEYS[1]
local ttl = tonumber(ARGV[1]) or 2592000
local version = tonumber(redis.call('HGET', key, '__version')) or 0
local fields = redis.call('HKEYS', key)
for i = 1, #fields do
  if fields[i] ~= '__version' then
    redis.call('HDEL', key, fields[i])
  end
end
version = version + 1
redis.call('HSET', key, '__version', tostring(version))
redis.call('EXPIRE', key, ttl)
return {'OK', tostring(version), '1', redis.call('HGETALL', key)}
`;

const MERGE_SCRIPT = `
local key = KEYS[1]
local entries = cjson.decode(ARGV[1])
local ttl = tonumber(ARGV[2]) or 2592000
local nowMs = tonumber(ARGV[3]) or 0
local maxQty = tonumber(ARGV[4]) or 99
local version = tonumber(redis.call('HGET', key, '__version')) or 0
if type(entries) ~= 'table' or #entries == 0 then
  if redis.call('EXISTS', key) == 0 then
    return {'OK', '0', '0', {}}
  end
  return {'OK', tostring(version), '0', redis.call('HGETALL', key)}
end
local fields = redis.call('HKEYS', key)
local maxAdded = 0
for i = 1, #fields do
  if fields[i] ~= '__version' then
    local raw = redis.call('HGET', key, fields[i])
    if raw then
      local ok, decoded = pcall(cjson.decode, raw)
      if ok and type(decoded) == 'table' then
        local a = tonumber(decoded.addedAt) or 0
        if a > maxAdded then maxAdded = a end
      end
    end
  end
end
local changed = 0
for i = 1, #entries do
  local entry = entries[i]
  local itemKey = entry.key
  local qty = math.floor(tonumber(entry.quantity) or 0)
  local available = math.floor(tonumber(entry.available) or 0)
  if type(itemKey) == 'string' and itemKey ~= '' and qty >= 1 and available >= 1 then
    if available > maxQty then available = maxQty end
    if qty > maxQty then qty = maxQty end
    local raw = redis.call('HGET', key, itemKey)
    local targetQty = nil
    local addedAt = nil
    if raw then
      local ok, decoded = pcall(cjson.decode, raw)
      if ok and type(decoded) == 'table' and tonumber(decoded.quantity) and tonumber(decoded.addedAt) then
        targetQty = math.floor(tonumber(decoded.quantity)) + qty
        addedAt = tonumber(decoded.addedAt)
      end
    end
    if not targetQty then
      addedAt = nowMs
      if addedAt <= maxAdded then addedAt = maxAdded + 1 end
      targetQty = qty
    end
    if addedAt > maxAdded then maxAdded = addedAt end
    if targetQty > available then targetQty = available end
    if targetQty < 1 then targetQty = 1 end
    if targetQty > maxQty then targetQty = maxQty end
    local value = '{"quantity":' .. string.format('%.0f', targetQty) .. ',"addedAt":' .. string.format('%.0f', addedAt) .. '}'
    redis.call('HSET', key, itemKey, value)
    changed = 1
  end
end
if changed == 1 then
  version = version + 1
  redis.call('HSET', key, '__version', tostring(version))
  redis.call('EXPIRE', key, ttl)
end
return {'OK', tostring(version), tostring(changed), redis.call('HGETALL', key)}
`;

const HYDRATE_SCRIPT = `
local key = KEYS[1]
if redis.call('EXISTS', key) == 1 then
  local version = tonumber(redis.call('HGET', key, '__version')) or 0
  return {'OK', tostring(version), '0', redis.call('HGETALL', key)}
end
local version = tonumber(ARGV[1]) or 0
local ttl = tonumber(ARGV[2]) or 2592000
redis.call('HSET', key, '__version', tostring(version))
for i = 3, #ARGV, 2 do
  redis.call('HSET', key, ARGV[i], ARGV[i + 1])
end
redis.call('EXPIRE', key, ttl)
return {'OK', tostring(version), '1', redis.call('HGETALL', key)}
`;

const flatToHash = (flat: unknown): Record<string, string> => {
  const hash: Record<string, string> = {};
  if (!Array.isArray(flat)) return hash;
  for (let index = 0; index + 1 < flat.length; index += 2) {
    hash[String(flat[index])] = String(flat[index + 1]);
  }
  return hash;
};

const parseCartHash = (
  hash: Record<string, string>,
  exists: boolean,
): CartCacheState => {
  const parsedVersion = Number.parseInt(hash[VERSION_FIELD] ?? "0", 10);
  const version =
    Number.isFinite(parsedVersion) && parsedVersion >= 0 ? parsedVersion : 0;
  const items: CartCacheItem[] = [];

  for (const [field, raw] of Object.entries(hash)) {
    if (field === VERSION_FIELD) continue;
    try {
      const decoded = JSON.parse(raw) as {
        quantity?: unknown;
        addedAt?: unknown;
      };
      const quantity = Math.floor(Number(decoded.quantity));
      const addedAt = Number(decoded.addedAt);
      if (
        Number.isFinite(quantity) &&
        quantity >= 1 &&
        Number.isFinite(addedAt)
      ) {
        const { variantId, sizeLabel } = parseCartCacheItemField(field);
        if (!variantId) continue;
        items.push({ variantId, sizeLabel, quantity, addedAt });
      }
    } catch {
      continue;
    }
  }

  items.sort(
    (a, b) =>
      a.addedAt - b.addedAt ||
      a.variantId.localeCompare(b.variantId) ||
      a.sizeLabel.localeCompare(b.sizeLabel),
  );

  return { exists, version, items };
};

const parseLuaResult = (raw: unknown): CartMutationResult => {
  if (!Array.isArray(raw) || raw.length < 3) {
    throw new CartCacheUnavailableError("Unexpected cart cache response.");
  }

  const status = String(raw[0]);
  if (
    status !== "OK" &&
    status !== "CART_MISSING" &&
    status !== "ITEM_MISSING"
  ) {
    throw new CartCacheUnavailableError("Unexpected cart cache status.");
  }

  const version = Math.max(0, Math.floor(Number(raw[1] ?? 0)) || 0);
  const changed = String(raw[2]) === "1";
  const hash = flatToHash(raw[3]);
  const exists = status !== "CART_MISSING" && Object.keys(hash).length > 0;

  return {
    status,
    version,
    changed,
    state: parseCartHash(hash, exists),
  };
};

const runMutation = async (
  scope: CartScope,
  script: string,
  args: string[],
): Promise<CartMutationResult> => {
  await discardDirtyCartKey(scope);
  const raw = await withRedis((redis) =>
    redis.eval(script, 1, cartRedisKey(scope), ...args),
  );
  return parseLuaResult(raw);
};

const assignAddedAt = (
  rows: Array<{
    variantId: string;
    sizeLabel: string;
    quantity: number;
    createdAt: Date;
  }>,
): CartCacheItem[] => {
  let lastAddedAt = 0;
  return rows.map((row) => {
    const base = row.createdAt.getTime();
    const addedAt = Number.isFinite(base) && base > lastAddedAt ? base : lastAddedAt + 1;
    lastAddedAt = addedAt;
    return {
      variantId: row.variantId,
      sizeLabel: row.sizeLabel,
      quantity: Math.max(1, Math.floor(row.quantity)),
      addedAt,
    };
  });
};

const loadPostgresCartSnapshot = async (
  scope: CartScope,
): Promise<{ hasCart: boolean; items: CartCacheItem[] }> => {
  if (scope.type === "market") {
    const cart = await prisma.cart.findUnique({
      where: { userId: scope.userId },
      select: {
        id: true,
        items: {
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: {
            variantId: true,
            sizeLabel: true,
            quantity: true,
            createdAt: true,
          },
        },
      },
    });
    if (!cart) return { hasCart: false, items: [] };
    return { hasCart: true, items: assignAddedAt(cart.items) };
  }

  const items = await prisma.storeCartItem.findMany({
    where: { userId: scope.userId, storeId: scope.storeId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      variantId: true,
      sizeLabel: true,
      quantity: true,
      createdAt: true,
    },
  });
  return { hasCart: items.length > 0, items: assignAddedAt(items) };
};

const hydrateCartFromPostgres = async (
  scope: CartScope,
): Promise<CartCacheState> => {
  const [snapshot, syncState] = await Promise.all([
    loadPostgresCartSnapshot(scope),
    prisma.cartSyncState.findUnique({
      where: { scope: cartScopeDbKey(scope) },
      select: { version: true },
    }),
  ]);
  const version = syncState?.version ?? 0;

  if (!snapshot.hasCart && version <= 0) {
    return { exists: false, version: 0, items: [] };
  }

  const args: string[] = [String(version), String(CART_TTL_SECONDS)];
  for (const item of snapshot.items) {
    args.push(
      cartCacheItemField(item.variantId, item.sizeLabel),
      JSON.stringify({ quantity: item.quantity, addedAt: item.addedAt }),
    );
  }

  const raw = await withRedis((redis) =>
    redis.eval(HYDRATE_SCRIPT, 1, cartRedisKey(scope), ...args),
  );
  return parseLuaResult(raw).state;
};

export const readCartState = async (
  scope: CartScope,
): Promise<CartCacheState> => {
  await discardDirtyCartKey(scope);
  const hash = await withRedis((redis) => redis.hgetall(cartRedisKey(scope)));
  if (Object.keys(hash).length > 0) {
    return parseCartHash(hash, true);
  }
  return hydrateCartFromPostgres(scope);
};

export const readCachedCartState = async (
  scope: CartScope,
): Promise<CartCacheState | null> => {
  await discardDirtyCartKey(scope);
  const hash = await withRedis((redis) => redis.hgetall(cartRedisKey(scope)));
  if (Object.keys(hash).length === 0) return null;
  return parseCartHash(hash, true);
};

export const getCachedCartVersion = async (
  scope: CartScope,
): Promise<number | null> => {
  await discardDirtyCartKey(scope);
  const raw = await withRedis((redis) =>
    redis.hget(cartRedisKey(scope), VERSION_FIELD),
  );
  if (raw === null) return null;
  const version = Number.parseInt(raw, 10);
  return Number.isFinite(version) && version >= 0 ? version : 0;
};

export const addCartItemToCache = async (
  scope: CartScope,
  variantId: string,
  sizeLabel: string | null | undefined,
  quantity: number,
  availableStock: number,
): Promise<CartCacheState> => {
  const result = await runMutation(scope, ADD_SCRIPT, [
    cartCacheItemField(variantId, sizeLabel),
    String(quantity),
    String(Math.max(0, Math.min(availableStock, MAX_CART_QUANTITY))),
    String(Date.now()),
    String(CART_TTL_SECONDS),
    String(MAX_CART_QUANTITY),
  ]);
  return result.state;
};

export const updateCartItemInCache = async (
  scope: CartScope,
  variantId: string,
  sizeLabel: string | null | undefined,
  quantity: number,
  availableStock: number,
): Promise<CartMutationResult> => {
  return runMutation(scope, UPDATE_SCRIPT, [
    cartCacheItemField(variantId, sizeLabel),
    String(quantity),
    String(Math.max(0, Math.min(availableStock, MAX_CART_QUANTITY))),
    String(CART_TTL_SECONDS),
    String(MAX_CART_QUANTITY),
  ]);
};

export const removeCartItemsFromCache = async (
  scope: CartScope,
  itemFields: string[],
  options: { forceBump?: boolean } = {},
): Promise<CartMutationResult> => {
  return runMutation(scope, REMOVE_SCRIPT, [
    String(CART_TTL_SECONDS),
    options.forceBump ? "1" : "0",
    ...itemFields,
  ]);
};

export const clearCartInCache = async (
  scope: CartScope,
): Promise<CartCacheState> => {
  const result = await runMutation(scope, CLEAR_SCRIPT, [
    String(CART_TTL_SECONDS),
  ]);
  return result.state;
};

export const mergeCartItemsInCache = async (
  scope: CartScope,
  entries: Array<{
    variantId: string;
    sizeLabel?: string | null;
    quantity: number;
    available: number;
  }>,
): Promise<CartMutationResult> => {
  return runMutation(scope, MERGE_SCRIPT, [
    JSON.stringify(
      entries.map((entry) => ({
        key: cartCacheItemField(entry.variantId, entry.sizeLabel),
        quantity: entry.quantity,
        available: entry.available,
      })),
    ),
    String(CART_TTL_SECONDS),
    String(Date.now()),
    String(MAX_CART_QUANTITY),
  ]);
};

const parseVariantMetadata = (
  raw: string | null,
  expectedVariantId: string,
): CartVariantMetadata | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CartVariantMetadata>;
    if (
      parsed.variantId !== expectedVariantId ||
      typeof parsed.productGroupId !== "string" ||
      typeof parsed.name !== "string" ||
      typeof parsed.variantStatus !== "string" ||
      typeof parsed.returnPeriodDays !== "number" ||
      !Number.isFinite(parsed.returnPeriodDays) ||
      typeof parsed.stock !== "number" ||
      !Number.isFinite(parsed.stock) ||
      typeof parsed.sellingPrice !== "number" ||
      !Number.isFinite(parsed.sellingPrice) ||
      typeof parsed.actualPrice !== "number" ||
      !Number.isFinite(parsed.actualPrice) ||
      typeof parsed.variantPublishStatus !== "string" ||
      typeof parsed.productStatus !== "string" ||
      !Array.isArray(parsed.sizeInventories) ||
      !parsed.group ||
      typeof parsed.group.storeId !== "string"
    ) {
      return null;
    }
    for (const entry of parsed.sizeInventories) {
      const size = entry as Partial<CartSizeInventoryMetadata>;
      if (
        typeof size.sizeLabel !== "string" ||
        size.sizeLabel.trim().length === 0 ||
        typeof size.quantity !== "number" ||
        !Number.isFinite(size.quantity) ||
        size.quantity < 0 ||
        typeof size.lowStockThreshold !== "number" ||
        !Number.isFinite(size.lowStockThreshold) ||
        size.lowStockThreshold < 0 ||
        typeof size.variantStatus !== "string" ||
        typeof size.sellingPrice !== "number" ||
        !Number.isFinite(size.sellingPrice) ||
        size.sellingPrice < 0 ||
        typeof size.actualPrice !== "number" ||
        !Number.isFinite(size.actualPrice) ||
        size.actualPrice < 0
      ) {
        return null;
      }
    }
    return parsed as CartVariantMetadata;
  } catch {
    return null;
  }
};

const metadataSelect = {
  id: true,
  name: true,
  variantValue: true,
  sellingPrice: true,
  actualPrice: true,
  variantStatus: true,
  returnPeriodDays: true,
  status: true,
  inventory: { select: { availableQuantity: true } },
  sizeInventories: {
    orderBy: { sortOrder: "asc" },
    select: {
      sizeLabel: true,
      availableQuantity: true,
      lowStockThreshold: true,
      variantStatus: true,
      sellingPrice: true,
      actualPrice: true,
    },
  },
  images: { select: { url: true, isCover: true } },
  productGroup: {
    select: {
      id: true,
      slug: true,
      title: true,
      brand: true,
      status: true,
      store: { select: { id: true, name: true, slug: true } },
    },
  },
} as const;

type VariantMetadataRow = {
  id: string;
  name: string;
  variantValue: string | null;
  sellingPrice: unknown;
  actualPrice: unknown;
  variantStatus: string;
  returnPeriodDays: number;
  status: string;
  inventory: { availableQuantity: number } | null;
  sizeInventories: (Omit<CartSizeInventoryMetadata, "quantity"> & { availableQuantity: number })[];
  images: { url: string; isCover: boolean }[];
  productGroup: {
    id: string;
    slug: string;
    title: string;
    brand: string;
    status: string;
    store: { id: string; name: string; slug: string };
  };
};

export const getVariantMetadata = async (
  variantIds: string[],
): Promise<Map<string, CartVariantMetadata>> => {
  const uniqueIds = [...new Set(variantIds.filter(Boolean))];
  const result = new Map<string, CartVariantMetadata>();
  if (uniqueIds.length === 0) return result;

  const rawValues = await withRedis((redis) =>
    redis.mget(uniqueIds.map(variantMetadataKey)),
  );
  const missing: string[] = [];

  rawValues.forEach((raw, index) => {
    const variantId = uniqueIds[index];
    const metadata = parseVariantMetadata(raw, variantId);
    if (metadata) {
      result.set(variantId, metadata);
    } else {
      missing.push(variantId);
    }
  });

  if (result.size) {
    // Cart decisions use a fresh batch of stock quantities even when metadata is cached.
    const stockRows = await prisma.productVariant.findMany({
      where: { id: { in: [...result.keys()] } },
      select: { id: true, inventory: { select: { availableQuantity: true } },
        sizeInventories: { select: { sizeLabel: true, availableQuantity: true } } },
    });
    const live = new Map(stockRows.map((row) => [row.id, row]));
    for (const [id, metadata] of result) {
      const row = live.get(id);
      if (!row) { result.delete(id); continue; }
      metadata.stock = row.inventory?.availableQuantity ?? 0;
      for (const entry of metadata.sizeInventories) {
        entry.quantity = row.sizeInventories.find((size) => size.sizeLabel === entry.sizeLabel)?.availableQuantity ?? 0;
      }
    }
  }
  if (missing.length === 0) return result;

  const rows = (await prisma.productVariant.findMany({
    where: { id: { in: missing } },
    select: metadataSelect,
  })) as unknown as VariantMetadataRow[];
  const fresh: CartVariantMetadata[] = rows.map((row) => {
    const cover =
      row.images.find((image) => image.isCover) ?? row.images[0];
    return {
      variantId: row.id,
      productGroupId: row.productGroup.id,
      name: row.name,
      variantValue: row.variantValue,
      sellingPrice: round2(Number(row.sellingPrice)),
      actualPrice: round2(Number(row.actualPrice)),
      variantStatus: row.variantStatus,
      returnPeriodDays: row.returnPeriodDays,
      stock: Math.max(0, row.inventory?.availableQuantity ?? 0),
      sizeInventories: row.sizeInventories.map((entry) => {
        const prices = effectiveSizePrices(row, entry);
        return {
          sizeLabel: entry.sizeLabel,
          quantity: Math.max(0, entry.availableQuantity),
          lowStockThreshold: entry.lowStockThreshold,
          variantStatus: entry.variantStatus,
          sellingPrice: prices.sellingPrice,
          actualPrice: prices.actualPrice,
        };
      }),
      variantPublishStatus: row.status,
      productStatus: row.productGroup.status,
      coverImageUrl: toHttps(cover?.url),
      group: {
        slug: row.productGroup.slug,
        title: row.productGroup.title,
        brand: row.productGroup.brand,
        storeId: row.productGroup.store.id,
        storeSlug: row.productGroup.store.slug,
        storeName: row.productGroup.store.name,
      },
    };
  });

  if (fresh.length > 0) {
    await withRedis(async (redis) => {
      const pipeline = redis.pipeline();
      for (const metadata of fresh) {
        pipeline.set(
          variantMetadataKey(metadata.variantId),
          JSON.stringify(metadata),
          "EX",
          VARIANT_META_TTL_SECONDS,
        );
      }
      const results = await pipeline.exec();
      if (!results) {
        throw new Error("Metadata cache write failed.");
      }
      for (const [error] of results) {
        if (error) throw error;
      }
    });
    for (const metadata of fresh) {
      result.set(metadata.variantId, metadata);
    }
  }

  return result;
};

export const invalidateCartVariantMetadata = async (
  variantIds: string[],
): Promise<void> => {
  const uniqueIds = [...new Set(variantIds.filter(Boolean))];
  if (!cacheRedis || uniqueIds.length === 0) return;
  try {
    await cacheRedis.del(...uniqueIds.map(variantMetadataKey));
  } catch {
    return;
  }
};

export const invalidateVariantMetadataForGroups = async (
  groupIds: string[],
): Promise<void> => {
  const uniqueIds = [...new Set(groupIds.filter(Boolean))];
  if (uniqueIds.length === 0) return;
  try {
    const variants = await prisma.productVariant.findMany({
      where: { productGroupId: { in: uniqueIds } },
      select: { id: true },
    });
    if (variants.length > 0) {
      await invalidateCartVariantMetadata(variants.map((variant) => variant.id));
    }
  } catch {
    return;
  }
};

export const buildCartResult = (
  entries: CartCacheItem[],
  metadata: Map<string, CartVariantMetadata>,
): CartResult => {
  let count = 0;
  let subtotal = 0;
  const items: CartLineResult[] = [];

  for (const entry of entries) {
    const meta = metadata.get(entry.variantId);
    if (!meta) continue;

    const nested = meta.sizeInventories.length > 0;
    const sizeEntry = nested
      ? sizeInventoryForMetadata(meta, entry.sizeLabel)
      : undefined;
    const { sellingPrice: selling, actualPrice: actual } = effectiveSizePrices(
      meta,
      sizeEntry,
    );
    const stock = availableStockForMetadata(meta, entry.sizeLabel);
    const maxQuantity = Math.min(stock, MAX_CART_QUANTITY);
    const quantity = Math.max(
      1,
      Math.min(entry.quantity, maxQuantity || entry.quantity),
    );

    count += quantity;
    subtotal += selling * quantity;

    items.push({
      variantId: entry.variantId,
      sizeLabel: normalizeSizeLabel(entry.sizeLabel) || null,
      quantity,
      maxQuantity,
      variantStatus: maxQuantity === 0 ? "OUT_OF_STOCK" : nested
        ? (sizeEntry?.variantStatus ?? "OUT_OF_STOCK")
        : meta.variantStatus,
      returnPeriodDays: meta.returnPeriodDays,
      variant: {
        name: meta.name,
        variantValue: meta.variantValue,
        sellingPrice: round2(selling),
        actualPrice: round2(actual),
        image: toHttps(meta.coverImageUrl),
      },
      group: meta.group,
    });
  }

  return { items, count, subtotal: round2(subtotal) };
};

import { useCallback } from "react";
import { useSWRConfig } from "swr";
import type { Cache, ScopedMutator } from "swr";

export interface OptimisticPatch<TData = any, TResult = any> {
  match: (key: string) => boolean;
  optimisticData: (current: TData | undefined, key: string) => TData | undefined;
  reconcile?: (
    current: TData | undefined,
    result: TResult,
    key: string,
  ) => TData | undefined;
}

export interface OptimisticMutationOptions<TResult = unknown, TData = any> {
  request: () => Promise<TResult>;
  patches: ReadonlyArray<OptimisticPatch<any, TResult>>;
  revalidate?: boolean;
}

interface OptimisticMutationContext<TResult = unknown, TData = any>
  extends OptimisticMutationOptions<TResult, TData> {
  cache: Cache;
  mutate: ScopedMutator;
}

type KeyLocks = Map<string, Promise<void>>;

const cacheLocks = new WeakMap<Cache, KeyLocks>();

function getCacheLocks(cache: Cache) {
  let locks = cacheLocks.get(cache);
  if (!locks) {
    locks = new Map();
    cacheLocks.set(cache, locks);
  }
  return locks;
}

function selectMatchedKeys(
  cache: Cache,
  patches: ReadonlyArray<OptimisticPatch<any, any>>,
) {
  const matched = new Set<string>();
  for (const key of cache.keys()) {
    let matches = 0;
    for (const patch of patches) {
      if (patch.match(key)) matches += 1;
    }
    if (matches > 1) {
      throw new Error(`Overlapping optimistic patches for cache key: ${key}`);
    }
    if (matches === 1) matched.add(key);
  }
  return Array.from(matched);
}

async function withKeyLocks<TResult>(
  cache: Cache,
  selectKeys: () => string[],
  task: (keys: string[]) => Promise<TResult>,
) {
  const locks = getCacheLocks(cache);

  for (;;) {
    const keys = selectKeys();
    const active = keys
      .map((key) => locks.get(key))
      .filter((lock): lock is Promise<void> => Boolean(lock));

    if (active.length > 0) {
      await Promise.all(active);
      continue;
    }

    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    for (const key of keys) locks.set(key, gate);

    try {
      return await task(keys);
    } finally {
      for (const key of keys) {
        if (locks.get(key) === gate) locks.delete(key);
      }
      release();
    }
  }
}

export async function executeOptimisticMutation<TResult, TData = any>({
  cache,
  mutate,
  patches,
  request,
  revalidate = true,
}: OptimisticMutationContext<TResult, TData>): Promise<TResult> {
  return withKeyLocks(
    cache,
    () => selectMatchedKeys(cache, patches),
    async (keys) => {
      const requestPromise = request();
      if (keys.length === 0) return requestPromise;

      const assignments = patches.flatMap((patch) =>
        keys
          .filter((key) => patch.match(key))
          .map((key) => ({ key, patch })),
      );

      const mutations = assignments.map(({ key, patch }) =>
        mutate(key, requestPromise, {
          optimisticData: (current) => patch.optimisticData(current, key),
          ...(patch.reconcile
            ? {
                populateCache: (result: TResult, current: TData | undefined) =>
                  patch.reconcile!(current, result, key),
              }
            : { populateCache: false }),
          rollbackOnError: true,
          revalidate: false,
          throwOnError: true,
        }),
      );

      const results = await Promise.allSettled(mutations);

      if (revalidate) {
        await Promise.allSettled(keys.map((key) => mutate(key)));
      }

      const failure = results.find(
        (result): result is PromiseRejectedResult =>
          result.status === "rejected",
      );
      if (failure) throw failure.reason;

      return requestPromise;
    },
  );
}

export function useOptimisticMutation() {
  const { cache, mutate } = useSWRConfig();
  return useCallback(
    function run<TResult, TData = any>(
      options: OptimisticMutationOptions<TResult, TData>,
    ) {
      return executeOptimisticMutation({ cache, mutate, ...options });
    },
    [cache, mutate],
  );
}

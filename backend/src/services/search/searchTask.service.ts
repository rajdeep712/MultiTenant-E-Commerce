import { Prisma } from "../../../generated/prisma/index.js";
import prisma from "../../db/prisma.js";
import { searchSyncQueue } from "../../queues/searchSync.queue.js";
import { syncProductToSearch } from "../search-sync.service.js";

type SearchTaskClient = Prisma.TransactionClient | typeof prisma;

const TASK_LOCK_STALE_MS = 5 * 60 * 1000;
const MAX_RETRY_DELAY_MS = 15 * 60 * 1000;
const BASE_RETRY_DELAY_MS = 30 * 1000;

export const markSearchIndexDirty = async (
  client: SearchTaskClient,
  groupId: string,
): Promise<{ productGroupId: string; revision: number }> => {
  const now = new Date();
  const task = await client.searchIndexTask.upsert({
    where: { productGroupId: groupId },
    create: {
      productGroupId: groupId,
      revision: 1,
      attempts: 0,
      availableAt: now,
    },
    update: {
      revision: { increment: 1 },
      attempts: 0,
      availableAt: now,
      lastError: null,
    },
    select: { productGroupId: true, revision: true },
  });
  return task;
};

export const enqueueSearchIndexTask = async (
  groupId: string,
  revision: number,
  attempts = 0,
): Promise<boolean> => {
  try {
    await searchSyncQueue.add(
      "SYNC_PRODUCT",
      { type: "SYNC_PRODUCT", groupId },
      { jobId: `search-${groupId}-${revision}-${attempts}` },
    );
    return true;
  } catch (error) {
    console.error("Failed to enqueue search index task:", error);
    return false;
  }
};

const chunk = <T,>(items: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
};

export const scheduleSearchSync = async (
  groupIds: string[],
): Promise<void> => {
  const uniqueIds = [
    ...new Set(groupIds.filter((groupId): groupId is string => Boolean(groupId))),
  ];
  if (uniqueIds.length === 0) return;

  for (const batch of chunk(uniqueIds, 20)) {
    const tasks = await Promise.all(
      batch.map((groupId) => markSearchIndexDirty(prisma, groupId)),
    );
    await Promise.all(
      tasks.map((task) =>
        enqueueSearchIndexTask(task.productGroupId, task.revision),
      ),
    );
  }
};

export const scheduleSearchSyncForStore = async (
  storeId: string,
): Promise<void> => {
  const groups = await prisma.productGroup.findMany({
    where: { storeId, status: "PUBLISHED" },
    select: { id: true },
  });
  await scheduleSearchSync(groups.map((group) => group.id));
};

export const enqueuePendingSearchTasks = async (
  limit = 100,
): Promise<number> => {
  const now = new Date();
  const staleBefore = new Date(now.getTime() - TASK_LOCK_STALE_MS);
  const tasks = await prisma.searchIndexTask.findMany({
    where: {
      availableAt: { lte: now },
      OR: [{ lockedAt: null }, { lockedAt: { lt: staleBefore } }],
    },
    orderBy: [{ availableAt: "asc" }, { updatedAt: "asc" }],
    take: limit,
    select: { productGroupId: true, revision: true, attempts: true },
  });
  await Promise.all(
    tasks.map((task) =>
      enqueueSearchIndexTask(task.productGroupId, task.revision, task.attempts),
    ),
  );
  return tasks.length;
};

export const processSearchIndexTask = async (
  groupId: string,
): Promise<void> => {
  const task = await prisma.searchIndexTask.findUnique({
    where: { productGroupId: groupId },
    select: {
      productGroupId: true,
      revision: true,
      attempts: true,
      availableAt: true,
    },
  });
  if (!task) return;

  const now = new Date();
  if (task.availableAt.getTime() > now.getTime()) return;

  const staleBefore = new Date(now.getTime() - TASK_LOCK_STALE_MS);
  const claim = await prisma.searchIndexTask.updateMany({
    where: {
      productGroupId: groupId,
      revision: task.revision,
      availableAt: { lte: now },
      OR: [{ lockedAt: null }, { lockedAt: { lt: staleBefore } }],
    },
    data: {
      lockedAt: now,
      attempts: { increment: 1 },
    },
  });
  if (claim.count === 0) return;

  try {
    await syncProductToSearch(groupId);

    const latest = await prisma.searchIndexTask.findUnique({
      where: { productGroupId: groupId },
      select: { revision: true },
    });
    if (!latest) return;

    if (latest.revision === task.revision) {
      await prisma.searchIndexTask.deleteMany({
        where: { productGroupId: groupId, revision: task.revision },
      });
      return;
    }

    await prisma.searchIndexTask.updateMany({
      where: { productGroupId: groupId, revision: task.revision },
      data: { lockedAt: null, availableAt: new Date() },
    });
    await enqueueSearchIndexTask(groupId, latest.revision);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Search indexing failed";
    const nextAttempts = task.attempts + 1;
    const delayMs = Math.min(
      BASE_RETRY_DELAY_MS * 2 ** Math.max(0, nextAttempts - 1),
      MAX_RETRY_DELAY_MS,
    );
    await prisma.searchIndexTask.updateMany({
      where: { productGroupId: groupId, revision: task.revision },
      data: {
        lockedAt: null,
        availableAt: new Date(Date.now() + delayMs),
        lastError: message.slice(0, 1000),
      },
    });
    throw error;
  }
};

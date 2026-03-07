import { db, type SyncQueueItem } from './db'

export async function addToSyncQueue(
  operation: SyncQueueItem['operation'],
  table: SyncQueueItem['table'],
  localId: string,
  data: Record<string, unknown>
): Promise<number> {
  return db.syncQueue.add({
    operation,
    table,
    localId,
    data,
    createdAt: new Date().toISOString(),
    retryCount: 0
  })
}

export async function getNextSyncItem(): Promise<SyncQueueItem | undefined> {
  return db.syncQueue
    .orderBy('createdAt')
    .first()
}

export async function getAllPendingItems(): Promise<SyncQueueItem[]> {
  return db.syncQueue
    .orderBy('createdAt')
    .toArray()
}

export async function removeSyncItem(id: number): Promise<void> {
  await db.syncQueue.delete(id)
}

export async function incrementRetryCount(id: number, error: string): Promise<void> {
  const item = await db.syncQueue.get(id)
  await db.syncQueue.update(id, {
    retryCount: (item?.retryCount ?? 0) + 1,
    lastError: error
  })
}

export async function getFailedItems(maxRetries = 3): Promise<SyncQueueItem[]> {
  return db.syncQueue
    .filter(item => item.retryCount >= maxRetries)
    .toArray()
}

export async function clearFailedItems(maxRetries = 3): Promise<void> {
  const failedItems = await getFailedItems(maxRetries)
  const ids = failedItems.map(item => item.id).filter((id): id is number => id !== undefined)
  await db.syncQueue.bulkDelete(ids)
}

export async function getSyncQueueStats(): Promise<{
  total: number
  pending: number
  failed: number
}> {
  const all = await db.syncQueue.toArray()
  const failed = all.filter(item => item.retryCount >= 3)

  return {
    total: all.length,
    pending: all.length - failed.length,
    failed: failed.length
  }
}

import type { CatchEvent, NotificationItem, OfflinePackage, OutboxMutation, SavedSpot, UserPreferences } from './types'

type StoreName = 'spots' | 'catches' | 'packages' | 'notifications' | 'preferences' | 'outbox'
type RecordByStore = {
  spots: SavedSpot
  catches: CatchEvent
  packages: OfflinePackage
  notifications: NotificationItem
  preferences: UserPreferences
  outbox: OutboxMutation
}

const DB_NAME = 'sirinapha-local'
const DB_VERSION = 1
let database: Promise<IDBDatabase> | undefined

// Memory Fallback กรณี IndexedDB โดนเบราว์เซอร์บนมือถือบล็อก
const memoryStore: Record<StoreName, Map<string, unknown>> = {
  spots: new Map(),
  catches: new Map(),
  packages: new Map(),
  notifications: new Map(),
  preferences: new Map(),
  outbox: new Map(),
}

function openDatabase(): Promise<IDBDatabase> {
  if (database) return database
  database = new Promise((resolve, reject) => {
    try {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB ไม่ได้รับการสนับสนุนบนอุปกรณ์นี้'))
        return
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        for (const name of ['spots', 'catches', 'packages', 'notifications', 'preferences', 'outbox'] as StoreName[]) {
          if (!request.result.objectStoreNames.contains(name)) {
            request.result.createObjectStore(name, { keyPath: 'id' })
          }
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error ?? new Error('เปิดฐานข้อมูลในเครื่องไม่สำเร็จ'))
    } catch (error) {
      reject(error)
    }
  })
  return database
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('จัดเก็บข้อมูลไม่สำเร็จ'))
  })
}

export const localRepository = {
  async all<S extends StoreName>(store: S): Promise<RecordByStore[S][]> {
    try {
      const db = await openDatabase()
      return (await requestResult(db.transaction(store).objectStore(store).getAll())) as RecordByStore[S][]
    } catch (error) {
      console.warn(`[IndexedDB Warning] สลับไปใช้ Memory Store สำหรับ "${store}":`, error)
      return Array.from(memoryStore[store].values()) as RecordByStore[S][]
    }
  },

  async get<S extends StoreName>(store: S, id: string): Promise<RecordByStore[S] | undefined> {
    try {
      const db = await openDatabase()
      return (await requestResult(db.transaction(store).objectStore(store).get(id))) as RecordByStore[S] | undefined
    } catch (error) {
      console.warn(`[IndexedDB Warning] อ่านข้อมูลจาก Memory Store ไม่สำเร็จ:`, error)
      return memoryStore[store].get(id) as RecordByStore[S] | undefined
    }
  },

  async put<S extends StoreName>(store: S, record: RecordByStore[S]): Promise<RecordByStore[S]> {
    // บันทึกลง Memory เสมอเป็นข้อมูลสำรอง
    if ('id' in record && typeof record.id === 'string') {
      memoryStore[store].set(record.id, record)
    }

    try {
      const db = await openDatabase()
      await requestResult(db.transaction(store, 'readwrite').objectStore(store).put(record))
    } catch (error) {
      console.warn(`[IndexedDB Warning] บันทึกข้อมูลลง Memory Store แทน:`, error)
    }
    return record
  },

  async remove(store: StoreName, id: string): Promise<void> {
    memoryStore[store].delete(id)
    try {
      const db = await openDatabase()
      await requestResult(db.transaction(store, 'readwrite').objectStore(store).delete(id))
    } catch (error) {
      console.warn(`[IndexedDB Warning] ลบข้อมูลใน Memory Store แทน:`, error)
    }
  },

  async persistMutation(
    entityType: 'spot' | 'catch',
    entityId: string,
    operation: 'upsert' | 'delete',
    payload: unknown
  ) {
    const id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now())
    return this.put('outbox', {
      id,
      entityType,
      entityId,
      operation,
      payload,
      createdAt: new Date().toISOString(),
    })
  },
}
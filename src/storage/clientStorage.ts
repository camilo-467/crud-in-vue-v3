import type { Client } from '@/types/client'
import { isValidClient, MAX_CLIENTS } from '@/domain/clientRules'

/** Clave versionada: si cambia el formato, se sube la versión en lugar de leer datos viejos. */
export const STORAGE_KEY = 'crud-clientes-vue:v1'

/** Mínimo necesario de Storage; permite inyectar uno falso en las pruebas. */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>

export interface LoadResult {
  clients: Client[]
  /** Cuántos registros guardados se descartaron por no ser válidos. */
  discarded: number
}

/** Devuelve localStorage si existe y se puede usar (puede estar bloqueado o lanzar en modo privado). */
export function getBrowserStorage(): KeyValueStorage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

/** Lee y valida los clientes guardados. Ante cualquier dato corrupto, descarta solo lo inválido. */
export function loadClients(storage: KeyValueStorage | null): LoadResult {
  if (!storage) return { clients: [], discarded: 0 }

  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return { clients: [], discarded: 0 }
  }
  if (raw === null) return { clients: [], discarded: 0 }

  let parsed: unknown
  try {
    // JSON.parse no ejecuta código; aun así validamos cada registro abajo.
    parsed = JSON.parse(raw)
  } catch {
    return { clients: [], discarded: 1 }
  }
  if (!Array.isArray(parsed)) return { clients: [], discarded: 1 }

  const clients: Client[] = []
  const seenIds = new Set<string>()
  const seenDocuments = new Set<string>()
  let discarded = 0

  for (const item of parsed as unknown[]) {
    if (
      clients.length < MAX_CLIENTS &&
      isValidClient(item) &&
      !seenIds.has(item.id) &&
      !seenDocuments.has(item.documentId)
    ) {
      seenIds.add(item.id)
      seenDocuments.add(item.documentId)
      clients.push(item)
    } else {
      discarded += 1
    }
  }
  return { clients, discarded }
}

/** Guarda la lista. Devuelve false si el navegador no lo permite (cuota llena, almacenamiento bloqueado). */
export function saveClients(storage: KeyValueStorage | null, clients: readonly Client[]): boolean {
  if (!storage) return false
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(clients))
    return true
  } catch {
    return false
  }
}

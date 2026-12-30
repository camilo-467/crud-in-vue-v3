import { describe, expect, it } from 'vitest'
import {
  loadClients,
  saveClients,
  STORAGE_KEY,
  type KeyValueStorage,
} from '@/storage/clientStorage'
import type { Client } from '@/types/client'

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & {
  data: Record<string, string>
} {
  const data = { ...initial }
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value
    },
  }
}

const client: Client = {
  id: '3f2b6c1e-8d4a-4b7e-9c2d-1a2b3c4d5e6f',
  fullName: 'Ana Gómez',
  documentId: '1053778899',
  email: 'ana@example.com',
  phone: '3001234567',
  city: '',
  createdAt: '2026-12-28T10:00:00.000Z',
}

describe('loadClients', () => {
  it('devuelve lista vacía sin almacenamiento o sin datos', () => {
    expect(loadClients(null)).toEqual({ clients: [], discarded: 0 })
    expect(loadClients(memoryStorage())).toEqual({ clients: [], discarded: 0 })
  })

  it('lee clientes válidos', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify([client]) })
    expect(loadClients(storage)).toEqual({ clients: [client], discarded: 0 })
  })

  it('descarta JSON corrupto o que no es un arreglo', () => {
    expect(loadClients(memoryStorage({ [STORAGE_KEY]: '{no json' })).discarded).toBe(1)
    expect(loadClients(memoryStorage({ [STORAGE_KEY]: '{"a":1}' })).clients).toEqual([])
  })

  it('descarta registros inválidos y duplicados, y conserva los válidos', () => {
    const duplicateDocument = { ...client, id: '00000000-0000-4000-8000-000000000000' }
    const storage = memoryStorage({
      [STORAGE_KEY]: JSON.stringify([client, { foo: 'bar' }, client, duplicateDocument]),
    })
    expect(loadClients(storage)).toEqual({ clients: [client], discarded: 3 })
  })

  it('no falla si el navegador lanza al leer', () => {
    const throwing: KeyValueStorage = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => undefined,
    }
    expect(loadClients(throwing)).toEqual({ clients: [], discarded: 0 })
  })
})

describe('saveClients', () => {
  it('guarda como JSON', () => {
    const storage = memoryStorage()
    expect(saveClients(storage, [client])).toBe(true)
    expect(JSON.parse(storage.data[STORAGE_KEY] ?? '[]')).toEqual([client])
  })

  it('devuelve false si la cuota está llena o no hay almacenamiento', () => {
    const full: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(saveClients(full, [client])).toBe(false)
    expect(saveClients(null, [client])).toBe(false)
  })
})

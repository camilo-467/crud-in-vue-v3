import { describe, expect, it } from 'vitest'
import { useClients } from '@/composables/useClients'
import { STORAGE_KEY, type KeyValueStorage } from '@/storage/clientStorage'
import type { ClientDraft } from '@/types/client'

function memoryStorage(): KeyValueStorage & { data: Record<string, string> } {
  const data: Record<string, string> = {}
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value
    },
  }
}

let counter = 0
const createId = (): string => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`
const now = (): Date => new Date('2026-12-28T10:00:00.000Z')

const draft = (overrides: Partial<ClientDraft> = {}): ClientDraft => ({
  fullName: 'Ana Gómez',
  documentId: '1053778899',
  email: 'ana@example.com',
  phone: '3001234567',
  city: '',
  ...overrides,
})

describe('useClients', () => {
  it('agrega un cliente normalizado, lo pone primero y lo guarda', () => {
    const storage = memoryStorage()
    const store = useClients({ storage, createId, now })
    store.addClient(draft({ fullName: 'Luis Pérez', documentId: '111111' }))
    const result = store.addClient(draft({ email: ' ANA@EXAMPLE.COM ' }))

    expect(result.ok).toBe(true)
    expect(store.clients.value.map((c) => c.fullName)).toEqual(['Ana Gómez', 'Luis Pérez'])
    expect(store.clients.value[0]?.email).toBe('ana@example.com')
    expect(JSON.parse(storage.data[STORAGE_KEY] ?? '[]')).toHaveLength(2)
  })

  it('devuelve errores y no guarda si el borrador es inválido', () => {
    const store = useClients({ storage: memoryStorage(), createId, now })
    const result = store.addClient(draft({ email: 'no-es-correo' }))
    expect(result).toMatchObject({ ok: false, errors: { email: expect.any(String) } })
    expect(store.clients.value).toHaveLength(0)
  })

  it('no permite dos clientes con el mismo documento', () => {
    const store = useClients({ storage: memoryStorage(), createId, now })
    store.addClient(draft())
    const result = store.addClient(draft({ fullName: 'Otra Persona', documentId: '1.053.778.899' }))
    expect(result).toMatchObject({
      ok: false,
      errors: { documentId: expect.stringMatching(/Ya hay un cliente/) },
    })
  })

  it('elimina por id y persiste el cambio', () => {
    const storage = memoryStorage()
    const store = useClients({ storage, createId, now })
    const added = store.addClient(draft())
    if (!added.ok) throw new Error('debería haberse agregado')

    expect(store.removeClient(added.client.id)?.fullName).toBe('Ana Gómez')
    expect(store.clients.value).toHaveLength(0)
    expect(JSON.parse(storage.data[STORAGE_KEY] ?? '[]')).toEqual([])
    expect(store.removeClient('no-existe')).toBeUndefined()
  })

  it('filtra con la búsqueda y la acota en longitud', () => {
    const store = useClients({ storage: null, createId, now })
    store.addClient(draft())
    store.addClient(
      draft({ fullName: 'José Ruiz', documentId: '222222', email: 'jose@example.com' }),
    )
    store.setQuery('jose')
    expect(store.filteredClients.value.map((c) => c.fullName)).toEqual(['José Ruiz'])
    store.setQuery('x'.repeat(500))
    expect(store.query.value).toHaveLength(80)
  })

  it('marca persisted en false si el guardado falla', () => {
    const failing: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    const store = useClients({ storage: failing, createId, now })
    store.addClient(draft())
    expect(store.persisted.value).toBe(false)
    expect(store.clients.value).toHaveLength(1)
  })
})

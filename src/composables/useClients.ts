import { computed, readonly, ref } from 'vue'
import type { Client, ClientDraft, ClientErrors } from '@/types/client'
import { hasErrors, MAX_CLIENTS, normalizeDraft, validateDraft } from '@/domain/clientRules'
import { filterClients, MAX_QUERY_LENGTH } from '@/domain/search'
import {
  getBrowserStorage,
  loadClients,
  saveClients,
  type KeyValueStorage,
} from '@/storage/clientStorage'

export type SaveResult = { ok: true; client: Client } | { ok: false; errors: ClientErrors }

export interface UseClientsOptions {
  /** Almacenamiento a usar; por defecto localStorage. null desactiva la persistencia. */
  storage?: KeyValueStorage | null
  /** Generador de ids; por defecto crypto.randomUUID (aleatorio criptográfico). */
  createId?: () => string
  /** Reloj inyectable para pruebas. */
  now?: () => Date
}

/**
 * Estado y operaciones de la lista de clientes.
 * Cada llamada crea su propio estado, así los componentes y las pruebas quedan aislados.
 */
export function useClients(options: UseClientsOptions = {}) {
  const storage = options.storage === undefined ? getBrowserStorage() : options.storage
  const createId = options.createId ?? (() => crypto.randomUUID())
  const now = options.now ?? (() => new Date())

  const initial = loadClients(storage)
  const clients = ref<Client[]>(initial.clients)
  const discardedOnLoad = initial.discarded
  const query = ref('')
  /** false si el último guardado falló: la interfaz avisa de que los datos no persistirán. */
  const persisted = ref(true)

  const filteredClients = computed(() => filterClients(clients.value, query.value))

  function persist(): void {
    persisted.value = saveClients(storage, clients.value)
  }

  function setQuery(value: string): void {
    query.value = value.slice(0, MAX_QUERY_LENGTH)
  }

  /**
   * Normaliza y valida un borrador. ignoreId excluye al propio cliente al comprobar
   * documentos repetidos (caso de edición).
   */
  function check(draft: ClientDraft, ignoreId?: string): SaveResult | ClientDraft {
    const normalized = normalizeDraft(draft)
    const errors = validateDraft(normalized)
    const duplicated = clients.value.some(
      (c) => c.id !== ignoreId && c.documentId === normalized.documentId,
    )
    if (!errors.documentId && duplicated) {
      errors.documentId = 'Ya hay un cliente registrado con ese documento.'
    }
    return hasErrors(errors) ? { ok: false, errors } : normalized
  }

  function addClient(draft: ClientDraft): SaveResult {
    const checked = check(draft)
    if ('ok' in checked) return checked
    const normalized = checked

    if (clients.value.length >= MAX_CLIENTS) {
      return {
        ok: false,
        errors: { fullName: `Llegaste al máximo de ${MAX_CLIENTS} clientes. Elimina alguno.` },
      }
    }

    const client: Client = Object.freeze({
      id: createId(),
      ...normalized,
      createdAt: now().toISOString(),
    })
    // Los más recientes primero.
    clients.value = [client, ...clients.value]
    persist()
    return { ok: true, client }
  }

  /** Actualiza los datos de un cliente existente; conserva su id y su fecha de registro. */
  function updateClient(id: string, draft: ClientDraft): SaveResult {
    const current = findClient(id)
    if (!current) {
      return { ok: false, errors: { fullName: 'Este cliente ya no existe. Recarga la lista.' } }
    }
    const checked = check(draft, id)
    if ('ok' in checked) return checked

    const client: Client = Object.freeze({
      ...checked,
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: now().toISOString(),
    })
    clients.value = clients.value.map((c) => (c.id === id ? client : c))
    persist()
    return { ok: true, client }
  }

  function findClient(id: string): Client | undefined {
    return clients.value.find((c) => c.id === id)
  }

  /** Elimina por id. Devuelve el cliente eliminado o undefined si no existía. */
  function removeClient(id: string): Client | undefined {
    const client = findClient(id)
    if (!client) return undefined
    clients.value = clients.value.filter((c) => c.id !== id)
    persist()
    return client
  }

  return {
    clients: readonly(clients),
    filteredClients,
    query: readonly(query),
    persisted: readonly(persisted),
    discardedOnLoad,
    setQuery,
    addClient,
    updateClient,
    findClient,
    removeClient,
  }
}

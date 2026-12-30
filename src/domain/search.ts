import type { Client } from '@/types/client'

/** Pasa a minúsculas y quita tildes para que "jose" encuentre a "José". */
export function foldText(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

/** Longitud máxima de la búsqueda: evita trabajo innecesario con textos enormes pegados. */
export const MAX_QUERY_LENGTH = 80

/**
 * Filtra clientes por nombre, documento, correo o ciudad.
 * Cada palabra de la búsqueda debe aparecer en alguno de esos campos.
 */
export function filterClients(clients: readonly Client[], query: string): Client[] {
  const terms = foldText(query.slice(0, MAX_QUERY_LENGTH)).split(/\s+/).filter(Boolean)
  if (terms.length === 0) return [...clients]

  return clients.filter((client) => {
    const haystack = foldText(
      [client.fullName, client.documentId, client.email, client.city].join(' '),
    )
    return terms.every((term) => haystack.includes(term))
  })
}

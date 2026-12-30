import { describe, expect, it } from 'vitest'
import { filterClients, foldText } from '@/domain/search'
import type { Client } from '@/types/client'

const make = (id: string, fullName: string, documentId: string, city = ''): Client => ({
  id,
  fullName,
  documentId,
  email: `${id}@example.com`,
  phone: '3001234567',
  city,
  createdAt: '2026-12-28T10:00:00.000Z',
})

const clients = [
  make('ana', 'Ana Gómez', '111111', 'Bogotá'),
  make('jose', 'José Ruiz', '222222', 'Manizales'),
  make('luis', 'Luis Pérez', '333333'),
]

describe('foldText', () => {
  it('quita tildes y pasa a minúsculas', () => {
    expect(foldText('  JOSÉ Ñandú ')).toBe('jose nandu')
  })
})

describe('filterClients', () => {
  it('devuelve todos si la búsqueda está vacía', () => {
    expect(filterClients(clients, '   ')).toHaveLength(3)
  })

  it('ignora tildes y mayúsculas', () => {
    expect(filterClients(clients, 'jose').map((c) => c.id)).toEqual(['jose'])
    expect(filterClients(clients, 'BOGOTA').map((c) => c.id)).toEqual(['ana'])
  })

  it('busca por documento y correo', () => {
    expect(filterClients(clients, '3333').map((c) => c.id)).toEqual(['luis'])
    expect(filterClients(clients, 'ana@').map((c) => c.id)).toEqual(['ana'])
  })

  it('exige que todas las palabras coincidan', () => {
    expect(filterClients(clients, 'ruiz manizales').map((c) => c.id)).toEqual(['jose'])
    expect(filterClients(clients, 'ruiz bogota')).toEqual([])
  })

  it('no modifica la lista original', () => {
    const copy = [...clients]
    filterClients(clients, 'ana')
    expect(clients).toEqual(copy)
  })
})

import { describe, expect, it } from 'vitest'
import { hasErrors, isValidClient, normalizeDraft, validateDraft } from '@/domain/clientRules'
import type { ClientDraft } from '@/types/client'

const validDraft = (overrides: Partial<ClientDraft> = {}): ClientDraft => ({
  fullName: 'María José Pérez',
  documentId: '1053778899',
  email: 'maria@example.com',
  phone: '+57 300 123 4567',
  city: 'Manizales',
  ...overrides,
})

describe('normalizeDraft', () => {
  it('recorta espacios, pasa el correo a minúsculas y limpia el documento', () => {
    const result = normalizeDraft(
      validDraft({
        fullName: '  Ana   Ruiz ',
        email: ' ANA@Example.COM ',
        documentId: '1.053-778 899',
      }),
    )
    expect(result.fullName).toBe('Ana Ruiz')
    expect(result.email).toBe('ana@example.com')
    expect(result.documentId).toBe('1053778899')
  })

  it('elimina caracteres de control', () => {
    expect(normalizeDraft(validDraft({ fullName: 'Ana\u0000 Ruiz' })).fullName).toBe('Ana Ruiz')
  })
})

describe('validateDraft', () => {
  it('acepta un borrador válido', () => {
    expect(validateDraft(validDraft())).toEqual({})
  })

  it('acepta ciudad vacía porque es opcional', () => {
    expect(validateDraft(validDraft({ city: '' }))).toEqual({})
  })

  it('exige los campos obligatorios', () => {
    const errors = validateDraft({ fullName: '', documentId: '', email: '', phone: '', city: '' })
    expect(Object.keys(errors).sort()).toEqual(['documentId', 'email', 'fullName', 'phone'])
  })

  it.each([['<script>alert(1)</script>'], ['Ana123'], ['Al'], ['A'.repeat(81)]])(
    'rechaza el nombre %s',
    (fullName) => {
      expect(validateDraft(validDraft({ fullName })).fullName).toBeDefined()
    },
  )

  it.each([['correo'], ['a@b'], ['a b@c.com'], ['a@@b.com']])('rechaza el correo %s', (email) => {
    expect(validateDraft(validDraft({ email })).email).toBeDefined()
  })

  it.each([['123'], ['abc1234567'], ['+57 300 123 4567 890 12']])(
    'rechaza el teléfono %s',
    (phone) => {
      expect(validateDraft(validDraft({ phone })).phone).toBeDefined()
    },
  )

  it('rechaza documentos con signos o demasiado cortos', () => {
    expect(validateDraft(validDraft({ documentId: 'AB#123' })).documentId).toBeDefined()
    expect(validateDraft(validDraft({ documentId: '1234' })).documentId).toBeDefined()
  })

  it('hasErrors refleja si hay errores', () => {
    expect(hasErrors({})).toBe(false)
    expect(hasErrors({ email: 'x' })).toBe(true)
  })
})

describe('isValidClient', () => {
  const stored = {
    id: '3f2b6c1e-8d4a-4b7e-9c2d-1a2b3c4d5e6f',
    ...validDraft(),
    createdAt: '2026-12-28T10:00:00.000Z',
  }

  it('acepta un cliente bien formado, con o sin fecha de edición', () => {
    expect(isValidClient(stored)).toBe(true)
    expect(isValidClient({ ...stored, updatedAt: '2026-12-30T08:00:00.000Z' })).toBe(true)
  })

  it.each([
    ['null', null],
    ['un arreglo', []],
    ['id que no es UUID', { ...stored, id: '1' }],
    ['fecha inválida', { ...stored, createdAt: 'ayer' }],
    ['campo con tipo incorrecto', { ...stored, phone: 3001234567 }],
    ['nombre con HTML', { ...stored, fullName: '<img src=x onerror=alert(1)>' }],
    ['correo sin normalizar', { ...stored, email: 'MARIA@example.com' }],
    ['fecha de edición inválida', { ...stored, updatedAt: 'mañana' }],
  ])('rechaza %s', (_label, value) => {
    expect(isValidClient(value)).toBe(false)
  })
})

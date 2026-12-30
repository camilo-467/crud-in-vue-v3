import type { Client, ClientDraft, ClientErrors, ClientField } from '@/types/client'

/** Límites de longitud: acotan lo que se guarda en localStorage y lo que se pinta. */
export const FIELD_LIMITS: Readonly<Record<ClientField, { min: number; max: number }>> = {
  fullName: { min: 3, max: 80 },
  documentId: { min: 5, max: 15 },
  email: { min: 6, max: 120 },
  phone: { min: 7, max: 20 },
  city: { min: 0, max: 60 },
}

/** Dígitos permitidos en un teléfono (E.164 admite hasta 15). */
export const PHONE_DIGITS = { min: 7, max: 15 } as const

/** Máximo de clientes: evita llenar el almacenamiento del navegador. */
export const MAX_CLIENTS = 500

// Letras (con tildes y ñ), espacios, apóstrofo, punto y guion.
const NAME_PATTERN = /^[\p{L}][\p{L}\p{M} '.-]*$/u
// Cédula, pasaporte o NIT: letras mayúsculas y dígitos, sin espacios ni signos.
const DOCUMENT_PATTERN = /^[A-Z0-9]+$/
// Validación práctica de correo (no RFC 5322 completo): algo@dominio.tld sin espacios.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/
// Prefijo + opcional y luego dígitos, espacios, guiones o paréntesis.
const PHONE_PATTERN = /^\+?[0-9 ()-]+$/
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Quita espacios sobrantes y caracteres de control. */
function cleanText(value: string): string {
  return value
    .replace(/\p{Cc}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Normaliza el borrador: recorta espacios, documento en mayúsculas sin separadores, correo en minúsculas. */
export function normalizeDraft(draft: ClientDraft): ClientDraft {
  return {
    fullName: cleanText(draft.fullName),
    documentId: cleanText(draft.documentId)
      .replace(/[\s.-]/g, '')
      .toUpperCase(),
    email: cleanText(draft.email).toLowerCase(),
    phone: cleanText(draft.phone),
    city: cleanText(draft.city),
  }
}

function checkLength(field: ClientField, value: string, label: string): string | undefined {
  const { min, max } = FIELD_LIMITS[field]
  if (value.length > max) return `${label} admite como máximo ${max} caracteres.`
  if (value.length < min) return `${label} debe tener al menos ${min} caracteres.`
  return undefined
}

/**
 * Valida un borrador ya normalizado. Devuelve un objeto vacío si todo es correcto.
 * Los mensajes están en español porque se muestran tal cual en la interfaz.
 */
export function validateDraft(draft: ClientDraft): ClientErrors {
  const errors: ClientErrors = {}

  if (draft.fullName === '') errors.fullName = 'Escribe el nombre completo.'
  else if (!NAME_PATTERN.test(draft.fullName))
    errors.fullName = 'El nombre solo puede tener letras, espacios, puntos, apóstrofos y guiones.'
  else {
    const lengthError = checkLength('fullName', draft.fullName, 'El nombre')
    if (lengthError) errors.fullName = lengthError
  }

  if (draft.documentId === '') errors.documentId = 'Escribe el número de documento.'
  else if (!DOCUMENT_PATTERN.test(draft.documentId))
    errors.documentId = 'El documento solo puede tener letras y números.'
  else {
    const lengthError = checkLength('documentId', draft.documentId, 'El documento')
    if (lengthError) errors.documentId = lengthError
  }

  if (draft.email === '') errors.email = 'Escribe el correo electrónico.'
  else if (draft.email.length > FIELD_LIMITS.email.max)
    errors.email = `El correo admite como máximo ${FIELD_LIMITS.email.max} caracteres.`
  else if (!EMAIL_PATTERN.test(draft.email))
    errors.email = 'Escribe un correo válido, por ejemplo nombre@dominio.com.'

  if (draft.phone === '') errors.phone = 'Escribe el teléfono.'
  else if (!PHONE_PATTERN.test(draft.phone))
    errors.phone =
      'El teléfono solo puede tener números, espacios, guiones, paréntesis y un + inicial.'
  else if (draft.phone.length > FIELD_LIMITS.phone.max)
    errors.phone = `El teléfono admite como máximo ${FIELD_LIMITS.phone.max} caracteres.`
  else {
    const digits = draft.phone.replace(/\D/g, '').length
    if (digits < PHONE_DIGITS.min || digits > PHONE_DIGITS.max)
      errors.phone = `El teléfono debe tener entre ${PHONE_DIGITS.min} y ${PHONE_DIGITS.max} dígitos.`
  }

  // La ciudad es opcional, pero si se escribe se valida igual que un nombre.
  if (draft.city !== '') {
    if (!NAME_PATTERN.test(draft.city))
      errors.city = 'La ciudad solo puede tener letras, espacios, puntos, apóstrofos y guiones.'
    else {
      const lengthError = checkLength('city', draft.city, 'La ciudad')
      if (lengthError) errors.city = lengthError
    }
  }

  return errors
}

export function hasErrors(errors: ClientErrors): boolean {
  return Object.keys(errors).length > 0
}

/**
 * Comprueba en tiempo de ejecución que un valor desconocido (por ejemplo, leído de localStorage)
 * es un cliente válido. Nunca confiamos en lo que hay guardado: el usuario o una extensión pueden editarlo.
 */
export function isValidClient(value: unknown): value is Client {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  const textFields = [
    'id',
    'fullName',
    'documentId',
    'email',
    'phone',
    'city',
    'createdAt',
  ] as const
  if (!textFields.every((field) => typeof record[field] === 'string')) return false

  const candidate = record as Record<(typeof textFields)[number], string>
  if (!UUID_PATTERN.test(candidate.id)) return false
  if (Number.isNaN(Date.parse(candidate.createdAt))) return false
  if (
    record.updatedAt !== undefined &&
    (typeof record.updatedAt !== 'string' || Number.isNaN(Date.parse(record.updatedAt)))
  )
    return false

  const draft: ClientDraft = {
    fullName: candidate.fullName,
    documentId: candidate.documentId,
    email: candidate.email,
    phone: candidate.phone,
    city: candidate.city,
  }
  // Lo guardado debe estar ya normalizado y pasar las mismas reglas que el formulario.
  const normalized = normalizeDraft(draft)
  const unchanged = (Object.keys(draft) as ClientField[]).every(
    (field) => draft[field] === normalized[field],
  )
  return unchanged && !hasErrors(validateDraft(draft))
}

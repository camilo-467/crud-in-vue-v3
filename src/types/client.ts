/** Cliente ya validado y guardado. */
export interface Client {
  readonly id: string
  readonly fullName: string
  readonly documentId: string
  readonly email: string
  readonly phone: string
  readonly city: string
  /** Fecha de registro en formato ISO 8601. */
  readonly createdAt: string
  /** Fecha de la última edición en formato ISO 8601, si se editó. */
  readonly updatedAt?: string
}

/** Datos tal como llegan del formulario, antes de validar. */
export interface ClientDraft {
  fullName: string
  documentId: string
  email: string
  phone: string
  city: string
}

export type ClientField = keyof ClientDraft

/** Errores por campo; un campo sin error no aparece. */
export type ClientErrors = Partial<Record<ClientField, string>>

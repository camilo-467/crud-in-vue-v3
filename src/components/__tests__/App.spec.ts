import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import App from '@/App.vue'
import type { UseClientsOptions } from '@/composables/useClients'

let wrapper: VueWrapper | undefined

function mountApp(): VueWrapper {
  const root = document.createElement('div')
  root.id = 'app'
  document.body.append(root)
  let counter = 0
  const clientsOptions: UseClientsOptions = {
    storage: null,
    createId: () => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`,
    now: () => new Date('2026-12-28T10:00:00.000Z'),
  }
  wrapper = mount(App, { props: { clientsOptions }, attachTo: root })
  return wrapper
}

async function register(w: VueWrapper, data: Record<string, string>): Promise<void> {
  for (const [name, value] of Object.entries(data)) {
    await w.find(`input[name="${name}"]`).setValue(value)
  }
  await w.find('form').trigger('submit')
  await flushPromises()
}

function dialog(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('[role="alertdialog"]')
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

const ana = {
  fullName: 'Ana Gómez',
  documentId: '1053778899',
  email: 'ana@example.com',
  phone: '3001234567',
}
const jose = {
  fullName: 'José Ruiz',
  documentId: '222222',
  email: 'jose@example.com',
  phone: '3109876543',
  city: 'Manizales',
}

describe('App', () => {
  it('muestra el estado vacío al inicio', () => {
    const w = mountApp()
    expect(w.text()).toContain('Todavía no hay clientes')
  })

  it('registra un cliente y lo muestra en una tarjeta con icono y nombre', async () => {
    const w = mountApp()
    await register(w, ana)
    const card = w.find('.client-card')
    expect(card.find('svg[aria-hidden="true"]').exists()).toBe(true)
    expect(card.find('h3').text()).toBe('Ana Gómez')
    expect((w.find('input[name="fullName"]').element as HTMLInputElement).value).toBe('')
    expect(w.find('.visually-hidden[role="status"]').text()).toBe('Cliente Ana Gómez registrado.')
  })

  it('muestra los errores, marca el campo y enfoca el primero inválido', async () => {
    const w = mountApp()
    await register(w, { ...ana, email: 'malo' })
    const email = w.find('input[name="email"]')
    expect(email.attributes('aria-invalid')).toBe('true')
    expect(w.text()).toContain('Escribe un correo válido')
    expect(document.activeElement).toBe(email.element)
    expect(w.findAll('.client-card')).toHaveLength(0)
  })

  it('pinta como texto lo que parezca HTML (sin inyección)', async () => {
    const w = mountApp()
    await register(w, { ...ana, fullName: '<img src=x onerror=alert(1)>' })
    expect(w.find('img').exists()).toBe(false)
    expect(w.findAll('.client-card')).toHaveLength(0)
  })

  it('busca clientes por nombre sin importar tildes', async () => {
    const w = mountApp()
    await register(w, ana)
    await register(w, jose)
    await w.find('input[type="search"]').setValue('jose')
    const names = w.findAll('.client-card h3').map((h) => h.text())
    expect(names).toEqual(['José Ruiz'])
    expect(w.text()).toContain('1 de 2 clientes')

    await w.find('input[type="search"]').setValue('nadie')
    expect(w.text()).toContain('Ningún cliente coincide')
  })

  it('pide confirmación antes de eliminar y cancela sin borrar', async () => {
    const w = mountApp()
    await register(w, ana)
    await w.find('button[aria-label="Eliminar a Ana Gómez"]').trigger('click')
    await flushPromises()

    expect(dialog()?.textContent).toContain('¿Estás seguro de eliminar a Ana Gómez?')
    const cancel = Array.from(dialog()?.querySelectorAll('button') ?? []).find(
      (b) => b.textContent?.trim() === 'Cancelar',
    )
    cancel?.click()
    await flushPromises()
    expect(dialog()).toBeNull()
    expect(w.findAll('.client-card')).toHaveLength(1)
  })

  it('elimina al confirmar y lleva el foco al título de la lista', async () => {
    const w = mountApp()
    await register(w, ana)
    await register(w, jose)
    await w.find('button[aria-label="Eliminar a Ana Gómez"]').trigger('click')
    await flushPromises()

    const confirm = Array.from(dialog()?.querySelectorAll('button') ?? []).find(
      (b) => b.textContent?.trim() === 'Sí, eliminar',
    )
    confirm?.click()
    await flushPromises()

    expect(dialog()).toBeNull()
    expect(w.findAll('.client-card h3').map((h) => h.text())).toEqual(['José Ruiz'])
    expect(document.activeElement?.id).toBe('list-heading')
    // Aviso visible de éxito tras eliminar.
    expect(w.find('.toast-region[role="status"]').text()).toContain(
      'Se eliminó correctamente a Ana Gómez.',
    )
  })

  it('edita un cliente desde su tarjeta y devuelve el foco a su botón Editar', async () => {
    const w = mountApp()
    await register(w, ana)
    await w.find('button[aria-label="Editar a Ana Gómez"]').trigger('click')
    await flushPromises()

    expect(w.find('#form-heading').text()).toBe('Editar cliente')
    const nameInput = w.find('input[name="fullName"]')
    expect((nameInput.element as HTMLInputElement).value).toBe('Ana Gómez')
    expect(document.activeElement).toBe(nameInput.element)

    await nameInput.setValue('Ana María Gómez')
    await w.find('form').trigger('submit')
    await flushPromises()

    expect(w.findAll('.client-card h3').map((h) => h.text())).toEqual(['Ana María Gómez'])
    expect(w.find('#form-heading').text()).toBe('Registrar cliente')
    expect(w.text()).toContain('Editado')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Editar a Ana María Gómez')
    expect(w.find('.visually-hidden[role="status"]').text()).toBe(
      'Cliente Ana María Gómez actualizado.',
    )
  })

  it('cancela la edición sin cambiar nada', async () => {
    const w = mountApp()
    await register(w, ana)
    await w.find('button[aria-label="Editar a Ana Gómez"]').trigger('click')
    await flushPromises()
    await w.find('input[name="fullName"]').setValue('Otro Nombre')
    const cancel = w.findAll('button').find((b) => b.text() === 'Cancelar edición')
    await cancel?.trigger('click')
    await flushPromises()

    expect(w.findAll('.client-card h3').map((h) => h.text())).toEqual(['Ana Gómez'])
    expect((w.find('input[name="fullName"]').element as HTMLInputElement).value).toBe('')
    expect(w.find('#form-heading').text()).toBe('Registrar cliente')
  })

  it('explica el CRUD y cómo está hecho', () => {
    const w = mountApp()
    const about = w.find('section[aria-labelledby="about-heading"]')
    expect(about.find('h2').text()).toBe('¿Qué es un CRUD?')
    const titles = about.findAll('.crud-item h3').map((h) => h.text())
    expect(titles).toHaveLength(4)
    expect(titles.join(' ')).toMatch(/Crear.*Listar.*Editar.*Eliminar/)
    expect(about.text()).toContain('TypeScript estricto')
    expect(about.text()).toContain('Pruebas unitarias')
    expect(about.text()).toContain('Cloudflare Workers')
    expect(about.text()).toContain('nombre@dominio.com')
  })

  it('muestra el crédito con el icono y el enlace seguro a GitHub', () => {
    const w = mountApp()
    const link = w.find('footer a')
    expect(link.attributes('href')).toBe('https://github.com/camilo-467')
    expect(link.attributes('rel')).toBe('noopener noreferrer')
    expect(link.text()).toContain('Creado por Juan Camilo Corrales Ortiz')
    const icon = link.find('svg')
    expect(icon.attributes('aria-hidden')).toBe('true')
    // El icono va antes del texto.
    expect(link.element.firstElementChild?.tagName.toLowerCase()).toBe('svg')
  })

  it('el aviso de eliminación se oculta solo y también con el botón Cerrar', async () => {
    vi.useFakeTimers()
    try {
      const w = mountApp()
      await register(w, ana)
      await register(w, jose)

      for (const name of ['Ana Gómez', 'José Ruiz']) {
        await w.find(`button[aria-label="Eliminar a ${name}"]`).trigger('click')
        await flushPromises()
        Array.from(dialog()?.querySelectorAll('button') ?? [])
          .find((b) => b.textContent?.trim() === 'Sí, eliminar')
          ?.click()
        await flushPromises()
        expect(w.find('.toast').text()).toContain(`Se eliminó correctamente a ${name}.`)

        if (name === 'Ana Gómez') {
          await vi.advanceTimersByTimeAsync(6000)
        } else {
          await w.find('button[aria-label="Cerrar aviso"]').trigger('click')
        }
        expect(w.find('.toast').exists()).toBe(false)
      }
    } finally {
      vi.useRealTimers()
    }
  })
})

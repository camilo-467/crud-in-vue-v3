import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'

let wrapper: VueWrapper | undefined
let appRoot: HTMLDivElement
let trigger: HTMLButtonElement

function dialog(): HTMLElement {
  const element = document.body.querySelector<HTMLElement>('[role="alertdialog"]')
  if (!element) throw new Error('el diálogo no está abierto')
  return element
}

function buttons(): HTMLButtonElement[] {
  return Array.from(dialog().querySelectorAll('button'))
}

async function mountDialog(open: boolean): Promise<VueWrapper> {
  wrapper = mount(ConfirmDialog, {
    props: { open, title: 'Eliminar cliente', message: '¿Estás seguro de eliminar a Ana?' },
    attachTo: appRoot,
  })
  await nextTick()
  await nextTick()
  return wrapper
}

beforeEach(() => {
  appRoot = document.createElement('div')
  appRoot.id = 'app'
  trigger = document.createElement('button')
  trigger.textContent = 'Eliminar'
  appRoot.append(trigger)
  document.body.append(appRoot)
  trigger.focus()
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

describe('ConfirmDialog', () => {
  it('no muestra nada cerrado', async () => {
    await mountDialog(false)
    expect(document.body.querySelector('[role="alertdialog"]')).toBeNull()
  })

  it('tiene rol, nombre y descripción accesibles', async () => {
    await mountDialog(true)
    const element = dialog()
    expect(element.getAttribute('aria-modal')).toBe('true')
    const title = document.getElementById(element.getAttribute('aria-labelledby') ?? '')
    const message = document.getElementById(element.getAttribute('aria-describedby') ?? '')
    expect(title?.textContent).toBe('Eliminar cliente')
    expect(message?.textContent).toBe('¿Estás seguro de eliminar a Ana?')
  })

  it('enfoca "Cancelar" al abrir y vuelve inerte el fondo', async () => {
    await mountDialog(true)
    expect(document.activeElement?.textContent?.trim()).toBe('Cancelar')
    expect(appRoot.inert).toBe(true)
    expect(appRoot.getAttribute('aria-hidden')).toBe('true')
  })

  it('emite cancel con Escape', async () => {
    const w = await mountDialog(true)
    dialog().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(w.emitted('cancel')).toHaveLength(1)
  })

  it('atrapa el foco con Tab y Shift+Tab', async () => {
    await mountDialog(true)
    const [cancel, confirm] = buttons()
    confirm?.focus()
    dialog().dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    expect(document.activeElement).toBe(cancel)
    dialog().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }),
    )
    expect(document.activeElement).toBe(confirm)
  })

  it('emite confirm y cancel desde los botones', async () => {
    const w = await mountDialog(true)
    const [cancel, confirm] = buttons()
    confirm?.click()
    cancel?.click()
    expect(w.emitted('confirm')).toHaveLength(1)
    expect(w.emitted('cancel')).toHaveLength(1)
  })

  it('al cerrar quita inert y devuelve el foco a quien lo abrió', async () => {
    const w = await mountDialog(true)
    await w.setProps({ open: false })
    await nextTick()
    expect(appRoot.inert).toBe(false)
    expect(appRoot.hasAttribute('aria-hidden')).toBe(false)
    expect(document.activeElement).toBe(trigger)
  })
})

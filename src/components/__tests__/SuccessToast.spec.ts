import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import SuccessToast from '@/components/SuccessToast.vue'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('SuccessToast', () => {
  it('tiene una región role="status" aunque no haya mensaje', () => {
    const w = mount(SuccessToast, { props: { message: null } })
    expect(w.find('[role="status"]').exists()).toBe(true)
    expect(w.find('.toast').exists()).toBe(false)
  })

  it('muestra el mensaje como texto (sin HTML) y se cierra solo', async () => {
    const w = mount(SuccessToast, { props: { message: '<b>hola</b>', duration: 1000 } })
    expect(w.find('.toast-message').text()).toBe('<b>hola</b>')
    expect(w.find('b').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(999)
    expect(w.emitted('close')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1)
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('pausa la cuenta atrás con el mouse encima y la reanuda al salir', async () => {
    const w = mount(SuccessToast, { props: { message: 'Listo', duration: 1000 } })
    await w.find('.toast').trigger('mouseenter')
    await vi.advanceTimersByTimeAsync(5000)
    expect(w.emitted('close')).toBeUndefined()
    await w.find('.toast').trigger('mouseleave')
    await vi.advanceTimersByTimeAsync(1000)
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('emite close con el botón Cerrar aviso', async () => {
    const w = mount(SuccessToast, { props: { message: 'Listo' } })
    await w.find('button[aria-label="Cerrar aviso"]').trigger('click')
    expect(w.emitted('close')).toHaveLength(1)
  })
})

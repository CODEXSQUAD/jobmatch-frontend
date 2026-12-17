import { afterEach, describe, expect, it, vi } from 'vitest'
import { requestJson } from '../src/shared/api/client'

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

describe('API client', () => {
  it('uses same-origin credentials and returns parsed JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ items: [] }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(requestJson('/api/vacancies')).resolves.toEqual({ items: [] })
    expect(fetchMock).toHaveBeenCalledWith('/api/vacancies', expect.objectContaining({ credentials: 'same-origin' }))
  })

  it('preserves the error message, code and HTTP status from the contract', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ code: 'validation_error', message: 'Проверьте поля.' }, { status: 400 })))
    await expect(requestJson('/api/resume/me')).rejects.toMatchObject({ status: 400, code: 'validation_error', message: 'Проверьте поля.' })
  })

  it('handles an empty proxy error without showing success', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 500 })))
    await expect(requestJson('/api/vacancies')).rejects.toMatchObject({ status: 500, message: expect.stringContaining('Проверьте запуск backend') })
  })

  it('explains network failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(requestJson('/api/vacancies')).rejects.toMatchObject({ code: 'network_error' })
  })

  it('rejects HTML from a misconfigured SPA fallback', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>app</html>', { status: 200 })))
    await expect(requestJson('/api/vacancies')).rejects.toMatchObject({ code: 'invalid_response' })
  })

  it('accepts empty 204 responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
    await expect(requestJson<void>('/api/auth/logout', { method: 'POST' })).resolves.toBeUndefined()
  })

  it('aborts a stalled request with a readable timeout', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('fetch', vi.fn((_path, options: RequestInit) => new Promise((_resolve, reject) => {
      options.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
    })))
    const result = expect(requestJson('/api/vacancies', { timeoutMs: 100 })).rejects.toMatchObject({ code: 'timeout' })
    await vi.advanceTimersByTimeAsync(100)
    await result
  })

  it('preserves caller cancellation instead of showing a network error', async () => {
    const controller = new AbortController()
    vi.stubGlobal('fetch', vi.fn((_path, options: RequestInit) => new Promise((_resolve, reject) => {
      options.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
    })))
    const result = expect(requestJson('/api/vacancies', { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' })
    controller.abort()
    await result
  })
})

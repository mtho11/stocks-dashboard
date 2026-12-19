import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// Shared by the UI tests (which opt into jsdom per file). Nothing here touches
// the network: quote/news requests get an empty payload unless a test overrides.
export function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
}

// Node 25+ ships its own (unconfigured) `localStorage` global that hides
// jsdom's, so give every test a fresh in-memory one.
function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, String(value)) },
    removeItem: (key: string) => { data.delete(key) },
    clear: () => data.clear(),
  }
}

beforeEach(() => {
  Object.defineProperty(window, 'localStorage', { configurable: true, value: memoryStorage() })
  window.history.replaceState(null, '', '/stocks-dashboard/')
  window.scrollTo = () => {}
  vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ data: [], items: [] })))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse } from '../../test/setup'
import { StockDetailPage } from '../StockDetailPage'

// jsdom has no canvas, so the chart library is replaced with spies.
const chart = vi.hoisted(() => {
  const series = () => ({ setData: vi.fn(), update: vi.fn(), createPriceLine: vi.fn() })
  const setRange = vi.fn()
  const created: ReturnType<typeof series>[] = []
  return {
    created,
    setRange,
    createChart: vi.fn(() => ({
      addSeries: () => { const s = series(); created.push(s); return s },
      panes: () => [{}, { setHeight: vi.fn() }],
      timeScale: () => ({ setVisibleLogicalRange: setRange }),
      remove: vi.fn(),
    })),
  }
})

vi.mock('lightweight-charts', () => ({
  createChart: chart.createChart,
  createSeriesMarkers: vi.fn(),
  CandlestickSeries: {},
  LineSeries: {},
}))

// Column order matches the quote request: name, close, change, open, high, low.
const quote = { data: [{ d: ['MSFT', 123.45, 1.5, 120, 125, 119] }], items: [] }

beforeEach(() => {
  chart.created.length = 0
  chart.createChart.mockClear()
  chart.setRange.mockClear()
  window.history.replaceState(null, '', '/stocks-dashboard/stock/MSFT')
})

describe('StockDetailPage', () => {
  it('shows the company and draws the chart', async () => {
    render(<StockDetailPage ticker="MSFT" />)
    expect(screen.getByRole('heading', { level: 1, name: /MSFT/ })).toBeTruthy()
    await waitFor(() => expect(chart.createChart).toHaveBeenCalled())
  })

  it('zooms with the range buttons and keeps ?range= in the URL', async () => {
    const user = userEvent.setup()
    render(<StockDetailPage ticker="MSFT" />)
    await waitFor(() => expect(chart.createChart).toHaveBeenCalled())

    chart.setRange.mockClear()
    await user.click(screen.getByRole('button', { name: '1M' }))
    expect(chart.setRange).toHaveBeenCalled()
    expect(window.location.search).toBe('?range=1M')
  })

  it('pushes a fresh quote into the chart without rebuilding it', async () => {
    const user = userEvent.setup()
    render(<StockDetailPage ticker="MSFT" />)
    await waitFor(() => expect(chart.createChart).toHaveBeenCalled())
    const builds = chart.createChart.mock.calls.length

    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(quote)))
    await user.click(screen.getByRole('button', { name: 'Refresh live quote' }))

    const candles = chart.created[0]
    await waitFor(() => expect(candles.update).toHaveBeenCalledWith(
      expect.objectContaining({ open: 120, high: 125, low: 119, close: 123.45 })
    ))
    expect(chart.createChart).toHaveBeenCalledTimes(builds)
  })
})

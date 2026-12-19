// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '../../test/setup'
import { StockDashboard } from '../StockDashboard'
import { stocks as aiCake } from '../../data/stocks'
import { cybersecurity } from '../../data/cybersecurity'

// Expectations are derived from the data files, never hardcoded: CI refreshes
// the market data before it runs the tests.
const headers = () => [...document.querySelectorAll('thead th')].map(th => th.textContent!.replace(/[▲▼]/g, ''))
const rows = () => [...document.querySelectorAll('tbody tr')] as HTMLElement[]
const column = (name: string) => {
  const i = headers().indexOf(name)
  return rows().map(row => row.querySelectorAll('td')[i].textContent!.trim())
}
const header = (name: string) =>
  [...document.querySelectorAll('thead th')][headers().indexOf(name)] as HTMLElement

describe('StockDashboard table', () => {
  it('shows every stock in the default list', () => {
    render(<StockDashboard />)
    expect(rows()).toHaveLength(aiCake.length)
  })

  it('places RS right after the favorite column', () => {
    render(<StockDashboard />)
    expect(headers().slice(0, 4)).toEqual(['★', 'RS', '#', 'Ticker'])
  })

  it('keeps the footer as wide as the header', () => {
    render(<StockDashboard />)
    const footer = [...document.querySelectorAll<HTMLTableCellElement>('tfoot td')]
    expect(footer.reduce((sum, td) => sum + td.colSpan, 0)).toBe(headers().length)
  })

  it('sorts by RS, highest first, by default', () => {
    render(<StockDashboard />)
    const ranks = column('RS').map(Number)
    expect(ranks).toEqual([...ranks].sort((a, b) => b - a))
  })

  it('re-sorts on a header click and reverses on a second click', async () => {
    const user = userEvent.setup()
    render(<StockDashboard />)
    const tickers = aiCake.map(s => s.ticker).sort()

    await user.click(header('Ticker'))
    expect(column('Ticker')).toEqual([...tickers].reverse())
    await user.click(header('Ticker'))
    expect(column('Ticker')).toEqual(tickers)
  })

  it('filters rows by the search box', async () => {
    const user = userEvent.setup()
    render(<StockDashboard />)
    const target = aiCake[0]

    await user.type(screen.getByPlaceholderText('Search ticker or company…'), target.company)
    expect(column('Company')).toContain(target.company)
    expect(rows().length).toBeLessThan(aiCake.length)
  })

  it('splits the list into year-to-date winners and losers', async () => {
    const user = userEvent.setup()
    render(<StockDashboard />)

    await user.click(screen.getByRole('button', { name: '▲ Winners' }))
    expect(rows()).toHaveLength(aiCake.filter(s => s.pctYTD >= 0).length)
    await user.click(screen.getByRole('button', { name: '▼ Losers' }))
    expect(rows()).toHaveLength(aiCake.filter(s => s.pctYTD < 0).length)
  })

  it('switches lists from the dropdown and records it in the URL', async () => {
    const user = userEvent.setup()
    render(<StockDashboard />)

    await user.selectOptions(screen.getByRole('combobox'), 'cybersecurity')
    expect(column('Ticker').sort()).toEqual(cybersecurity.map(s => s.ticker).sort())
    expect(window.location.pathname).toBe('/stocks-dashboard/cybersecurity')
  })

  it('remembers favorites across a remount', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<StockDashboard />)
    const ticker = aiCake[0].ticker

    await user.click(screen.getByRole('button', { name: `Add ${ticker} to favorites` }))
    unmount()
    render(<StockDashboard />)
    expect(screen.getByRole('button', { name: `Remove ${ticker} from favorites` })).toBeTruthy()
  })

  it('builds a custom list and rejects an unknown ticker', async () => {
    const user = userEvent.setup()
    render(<StockDashboard />)

    await user.click(screen.getByRole('button', { name: '📁 My Lists' }))
    await user.type(screen.getByPlaceholderText('New list name…'), 'Mine{Enter}')
    const addTicker = screen.getByPlaceholderText('Add ticker (e.g. AAPL)…')
    await user.type(addTicker, 'msft{Enter}')
    expect(column('Ticker')).toEqual(['MSFT'])

    await user.clear(addTicker)
    await user.type(addTicker, 'NOPE{Enter}')
    expect(within(document.body).getByText(/"NOPE" isn't in/)).toBeTruthy()
    expect(rows()).toHaveLength(1)
  })
})

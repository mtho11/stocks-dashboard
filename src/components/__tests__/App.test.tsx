// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '../../test/setup'
import App from '../../App'
import { TickerTape } from '../TickerTape'
import { nasdaq100 } from '../../data/nasdaq100'
import { THEMES } from '../../utils/theme'

describe('App routing', () => {
  it('renders the About page and navigates back to the dashboard', async () => {
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/stocks-dashboard/about')
    render(<App />)

    expect(screen.getByRole('heading', { name: /About Mike's Market Monitor/ })).toBeTruthy()
    await user.click(screen.getAllByRole('button', { name: '← Back to Dashboard' })[0])
    expect(screen.getByRole('table')).toBeTruthy()
  })

  it('explains when a ticker is unknown', () => {
    window.history.replaceState(null, '', '/stocks-dashboard/stock/NOPE')
    render(<App />)
    expect(screen.getByText(/isn't in any known stock list/)).toBeTruthy()
  })
})

describe('TickerTape', () => {
  it('leads with the biggest movers and opens the detail page on click', async () => {
    const user = userEvent.setup()
    render(<TickerTape stocks={nasdaq100} t={THEMES.dark} />)
    const biggest = [...nasdaq100].sort((a, b) => Math.abs(b.pct1D) - Math.abs(a.pct1D))[0]

    const first = screen.getAllByRole('link')[0]
    expect(first.getAttribute('aria-label')).toBe(`Open ${biggest.ticker} detail page`)
    await user.click(first)
    expect(window.location.pathname).toBe(`/stocks-dashboard/stock/${biggest.ticker}`)
  })
})

// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import Home from './Home'
import type { Module, Quota } from '../services/api'

const quota: Quota = { limit: 1_000_000, used: 245_000, remaining: 755_000, reserved: 0, resetDate: '2027-01-01T00:00:00Z', asOf: '2026-12-01T00:00:00Z', scope: 'user' }
const modules: Module[] = [{ moduleName: 'spark', displayName: 'Spark', description: 'Planning knowledge', isEnabled: true, features: [] }]

afterEach(cleanup)

describe('Home dashboard', () => {
  it('shows assigned applications without the quota summary', () => {
    const open = vi.fn()
    render(<Home modules={modules} quota={quota} breakdown={[{ moduleName: 'spark', totalTokens: 100_000 }]} onOpen={open} onRetry={vi.fn()} launching={null} />)
    expect(screen.getByRole('heading', { name: 'You can select your AI Application' })).toBeTruthy()
    expect(screen.queryByText('Your monthly quota')).toBeNull()
    expect(screen.queryByText('Monthly allocation')).toBeNull()
    expect(screen.queryByText('Tokens consumed')).toBeNull()
    expect(screen.queryByText('Remaining quota')).toBeNull()
    expect(screen.getByText('100,000 tokens used')).toBeTruthy()
    expect(screen.queryByText('MatchPoint')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /open spark/i }))
    expect(open).toHaveBeenCalledWith(modules[0])
  })

  it('allows retry when no modules are assigned', () => {
    const retry = vi.fn()
    render(<Home modules={[]} quota={{ ...quota, limit: 0, used: 0, remaining: 0 }} breakdown={[]} onOpen={vi.fn()} onRetry={retry} launching={null} />)
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(retry).toHaveBeenCalledOnce()
  })
})

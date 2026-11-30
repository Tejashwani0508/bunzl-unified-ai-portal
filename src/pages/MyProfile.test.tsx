// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import MyProfile from './MyProfile'
import { demoEmployees } from '../config/demoEmployees'

afterEach(cleanup)

it('shows the configured email for the selected employee', () => {
  render(<MyProfile employee={{ ...demoEmployees[1], email: 'ashok@example.test' }} />)
  expect(screen.getByText('ashok@example.test')).toBeTruthy()
  expect(screen.getByText('Ashok')).toBeTruthy()
})

it('treats a blank email as not configured', () => {
  render(<MyProfile employee={{ ...demoEmployees[0], email: '  ' }} />)
  expect(screen.getByText('Not configured')).toBeTruthy()
})

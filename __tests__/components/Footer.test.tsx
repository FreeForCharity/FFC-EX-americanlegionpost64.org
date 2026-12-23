import React from 'react'
import { render, screen } from '@testing-library/react'
import { axe, toHaveNoViolations } from 'jest-axe'
import Footer from '../../src/components/footer'

// Extend Jest matchers
expect.extend(toHaveNoViolations)

describe('Footer component', () => {
  it('should render the footer', () => {
    render(<Footer />)
    const footer = screen.getByRole('contentinfo')
    expect(footer).toBeInTheDocument()
  })

  it('should display Quick Links section', () => {
    render(<Footer />)
    expect(screen.getByText('Quick Links')).toBeInTheDocument()
  })

  it('should display Contact section with contact information', () => {
    render(<Footer />)
    // "Contact" now appears as both the column heading and a quick-link entry.
    expect(screen.getAllByText('Contact').length).toBeGreaterThan(0)
  })

  it('should have social media link(s)', () => {
    render(<Footer />)
    const links = screen.getAllByRole('link')
    expect(links.length).toBeGreaterThan(0)
  })

  it('should display the current year in copyright', () => {
    render(<Footer />)
    const currentYear = new Date().getFullYear()
    expect(screen.getByText(new RegExp(currentYear.toString()))).toBeInTheDocument()
  })

  it('should display American Legion Post 64 copyright', () => {
    render(<Footer />)
    expect(screen.getByText(/American Legion Post 64/i)).toBeInTheDocument()
  })

  it('should have email contact link', () => {
    render(<Footer />)
    const links = screen.getAllByRole('link')
    const emailLinks = links.filter((link) => link.getAttribute('href')?.includes('mailto:'))
    expect(emailLinks).toHaveLength(1)
    expect(emailLinks[0]).toHaveAttribute('href', 'mailto:admin@americanlegionpost64.org')
    expect(emailLinks[0]).toHaveTextContent('admin@americanlegionpost64.org')
  })

  it('should not have accessibility violations', async () => {
    const { container } = render(<Footer />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})

/**
 * Component tests for the AddItemForm component functionality.
 * 
 * Why these tests:
 * - Ensures form renders correctly with proper elements
 * - Verifies URL validation works for various input formats
 * - Tests successful item addition flow
 * - Confirms error handling for API failures
 * - Validates loading states during submission
 * - Tests form clearing after successful submission
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AddItemForm from '@/components/AddItemForm'

// Mock fetch for API calls
const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>

describe('AddItemForm Component', () => {
  const mockOnItemAdded = jest.fn()

  const defaultProps = {
    onItemAdded: mockOnItemAdded
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  /**
   * Test 1: Renders form with all required elements
   */
  it('renders form with all required elements', () => {
    render(<AddItemForm {...defaultProps} />)

    // Check for input field
    const input = screen.getByPlaceholderText(/paste a product url/i)
    expect(input).toBeInTheDocument()

    // Check for submit button
    const button = screen.getByRole('button', { name: /track/i })
    expect(button).toBeInTheDocument()

    // Check for URL icon
    const icon = document.querySelector('svg')
    expect(icon).toBeInTheDocument()
  })

  /**
   * Test 2: Shows validation error for empty input
   */
  it('shows validation error for empty input', async () => {
    const user = userEvent.setup()
    render(<AddItemForm {...defaultProps} />)

    const button = screen.getByRole('button', { name: /track/i })
    await user.click(button)

    expect(screen.getByText(/please enter a product url/i)).toBeInTheDocument()
  })

  /**
   * Test 3: Shows validation error for invalid URL format
   */
  it('shows validation error for invalid URL format', async () => {
    const user = userEvent.setup()
    render(<AddItemForm {...defaultProps} />)

    const input = screen.getByPlaceholderText(/paste a product url/i)
    const button = screen.getByRole('button', { name: /track/i })

    await user.type(input, 'not-a-valid-url')
    await user.click(button)

    expect(screen.getByText(/please enter a valid url/i)).toBeInTheDocument()
  })

  /**
   * Test 4: Accepts valid HTTP URLs
   */
  it('accepts valid HTTP URLs', async () => {
    const user = userEvent.setup()
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), { status: 200 })
    )

    render(<AddItemForm {...defaultProps} />)

    const input = screen.getByPlaceholderText(/paste a product url/i)
    const button = screen.getByRole('button', { name: /track/i })

    await user.type(input, 'http://example.com/product')
    await user.click(button)

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: 'http://example.com/product' }),
      })
    })
  })

  /**
   * Test 5: Accepts valid HTTPS URLs
   */
  it('accepts valid HTTPS URLs', async () => {
    const user = userEvent.setup()
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), { status: 200 })
    )

    render(<AddItemForm {...defaultProps} />)

    const input = screen.getByPlaceholderText(/paste a product url/i)
    const button = screen.getByRole('button', { name: /track/i })

    await user.type(input, 'https://example.com/product')
    await user.click(button)

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com/product' }),
      })
    })
  })

  /**
   * Test 6: Trims whitespace from URLs
   */
  it('trims whitespace from URLs before submission', async () => {
    const user = userEvent.setup()
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), { status: 200 })
    )

    render(<AddItemForm {...defaultProps} />)

    const input = screen.getByPlaceholderText(/paste a product url/i)
    const button = screen.getByRole('button', { name: /track/i })

    await user.type(input, '  https://example.com/product  ')
    await user.click(button)

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: 'https://example.com/product' }),
      })
    })
  })

  /**
   * Test 7: Handles successful form submission
   */
  it('handles successful form submission', async () => {
    const user = userEvent.setup()
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), { status: 200 })
    )

    render(<AddItemForm {...defaultProps} />)

    const input = screen.getByPlaceholderText(/paste a product url/i)
    const button = screen.getByRole('button', { name: /track/i })

    await user.type(input, 'https://example.com/product')
    await user.click(button)

    // Should call onItemAdded callback
    await waitFor(() => {
      expect(mockOnItemAdded).toHaveBeenCalled()
    })

    // Should clear the input field
    await waitFor(() => {
      expect(input).toHaveValue('')
    })
  })

  /**
   * Test 8: Shows loading state during submission
   */
  it('shows loading state during submission', async () => {
    const user = userEvent.setup()
    
    // Mock a delayed response
    let resolveSubmit: (value: any) => void
    const submitPromise = new Promise((resolve) => {
      resolveSubmit = resolve
    })
    mockFetch.mockReturnValue(submitPromise)

    render(<AddItemForm {...defaultProps} />)

    const input = screen.getByPlaceholderText(/paste a product url/i)
    const button = screen.getByRole('button', { name: /track/i })

    await user.type(input, 'https://example.com/product')
    await user.click(button)

    // Should show loading text
    await waitFor(() => {
      expect(screen.getByText(/adding.../i)).toBeInTheDocument()
    })

    // Should disable input and button
    expect(input).toBeDisabled()
    expect(button).toBeDisabled()

    // Resolve the promise
    resolveSubmit(new Response(JSON.stringify({ success: true }), { status: 200 }))
  })

  /**
   * Test 9: Handles API errors gracefully
   */
  it('handles API errors gracefully', async () => {
    const user = userEvent.setup()
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Item already exists' }), { status: 400 })
    )

    render(<AddItemForm {...defaultProps} />)

    const input = screen.getByPlaceholderText(/paste a product url/i)
    const button = screen.getByRole('button', { name: /track/i })

    await user.type(input, 'https://example.com/product')
    await user.click(button)

    // Should show error message
    await waitFor(() => {
      expect(screen.getByText(/item already exists/i)).toBeInTheDocument()
    })

    // Should not call onItemAdded
    expect(mockOnItemAdded).not.toHaveBeenCalled()

    // Should not clear input (so user can modify and retry)
    expect(input).toHaveValue('https://example.com/product')
  })

  /**
   * Test 10: Handles network errors
   */
  it('handles network errors', async () => {
    const user = userEvent.setup()
    mockFetch.mockRejectedValueOnce(new Error('Network error'))

    render(<AddItemForm {...defaultProps} />)

    const input = screen.getByPlaceholderText(/paste a product url/i)
    const button = screen.getByRole('button', { name: /track/i })

    await user.type(input, 'https://example.com/product')
    await user.click(button)

    // Should show generic error message
    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeInTheDocument()
    })
  })

  /**
   * Test 11: Clears errors when user starts typing
   */
  it('clears errors when user starts typing', async () => {
    const user = userEvent.setup()
    render(<AddItemForm {...defaultProps} />)

    const input = screen.getByPlaceholderText(/paste a product url/i)
    const button = screen.getByRole('button', { name: /track/i })

    // Submit empty form to generate error
    await user.click(button)
    expect(screen.getByText(/please enter a product url/i)).toBeInTheDocument()

    // Start typing - error should disappear
    await user.type(input, 'h')
    expect(screen.queryByText(/please enter a product url/i)).not.toBeInTheDocument()
  })

  /**
   * Test 12: Button is disabled when input is empty
   */
  it('button is disabled when input is empty', () => {
    render(<AddItemForm {...defaultProps} />)

    const button = screen.getByRole('button', { name: /track/i })
    expect(button).toBeDisabled()
  })

  /**
   * Test 13: Button is enabled when input has value
   */
  it('button is enabled when input has value', async () => {
    const user = userEvent.setup()
    render(<AddItemForm {...defaultProps} />)

    const input = screen.getByPlaceholderText(/paste a product url/i)
    const button = screen.getByRole('button', { name: /track/i })

    await user.type(input, 'https://example.com')
    expect(button).not.toBeDisabled()
  })

  /**
   * Test 14: Form can be submitted by pressing Enter
   */
  it('form can be submitted by pressing Enter', async () => {
    const user = userEvent.setup()
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), { status: 200 })
    )

    render(<AddItemForm {...defaultProps} />)

    const input = screen.getByPlaceholderText(/paste a product url/i)

    await user.type(input, 'https://example.com/product')
    await user.keyboard('{Enter}')

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalled()
    })
  })

  /**
   * Test 15: Handles API response without error property
   */
  it('handles API response without error property', async () => {
    const user = userEvent.setup()
    mockFetch.mockResolvedValueOnce(
      new Response('Internal Server Error', { status: 500 })
    )

    render(<AddItemForm {...defaultProps} />)

    const input = screen.getByPlaceholderText(/paste a product url/i)
    const button = screen.getByRole('button', { name: /track/i })

    await user.type(input, 'https://example.com/product')
    await user.click(button)

    // Should show fallback error message
    await waitFor(() => {
      expect(screen.getByText(/failed to add item/i)).toBeInTheDocument()
    })
  })
})
/**
 * Component tests for the ItemList component functionality.
 * 
 * Why these tests:
 * - Ensures item list renders correctly with proper data display
 * - Verifies delete functionality works with confirmation
 * - Tests loading and empty states
 * - Confirms item selection works correctly
 * - Validates responsive behavior (store column hiding on mobile)
 * - Tests price drop indicators display properly
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ItemList from '@/components/ItemList'
import { Item } from '@/app/(main)/dashboard/page'

// Mock fetch for delete operations
const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>

// Mock confirm dialog
const originalConfirm = window.confirm
beforeAll(() => {
  window.confirm = jest.fn()
})

afterAll(() => {
  window.confirm = originalConfirm
})

const mockConfirm = window.confirm as jest.MockedFunction<typeof window.confirm>

describe('ItemList Component', () => {
  const mockItems: Item[] = [
    {
      id: '1',
      url: 'https://example.com/product1',
      title: 'Test Product 1',
      imageUrl: 'https://example.com/image1.jpg',
      store: 'example.com',
      userId: 'user1',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      latestPrice: 29.99,
      priceHistory: [
        { id: 'p1', price: 35.99, createdAt: '2024-01-01T00:00:00Z' },
        { id: 'p2', price: 29.99, createdAt: '2024-01-02T00:00:00Z' }
      ]
    },
    {
      id: '2',
      url: 'https://example.com/product2',
      title: 'Test Product 2',
      imageUrl: null,
      store: 'store.com',
      userId: 'user1',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      latestPrice: 19.99,
      priceHistory: [
        { id: 'p3', price: 19.99, createdAt: '2024-01-01T00:00:00Z' }
      ]
    }
  ]

  const defaultProps = {
    items: mockItems,
    selectedItem: null,
    onItemSelected: jest.fn(),
    onItemDeleted: jest.fn(),
    isLoading: false
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  /**
   * Test 1: Renders items correctly with all data
   */
  it('renders items with correct data', () => {
    render(<ItemList {...defaultProps} />)

    // Check table headers
    expect(screen.getByText('Product')).toBeInTheDocument()
    expect(screen.getByText('Store')).toBeInTheDocument()
    expect(screen.getByText('Price')).toBeInTheDocument()

    // Check first item
    expect(screen.getByText('Test Product 1')).toBeInTheDocument()
    expect(screen.getByText('example.com')).toBeInTheDocument()
    expect(screen.getByText('$29.99')).toBeInTheDocument()

    // Check second item
    expect(screen.getByText('Test Product 2')).toBeInTheDocument()
    expect(screen.getByText('store.com')).toBeInTheDocument()
    expect(screen.getByText('$19.99')).toBeInTheDocument()
  })

  /**
   * Test 2: Shows loading state correctly
   */
  it('shows loading state with skeleton rows', () => {
    render(<ItemList {...defaultProps} isLoading={true} />)

    // Should show table headers
    expect(screen.getByText('Product')).toBeInTheDocument()

    // Should show skeleton loading elements
    const skeletonElements = document.querySelectorAll('.animate-pulse')
    expect(skeletonElements.length).toBeGreaterThan(0)

    // Should not show actual item data
    expect(screen.queryByText('Test Product 1')).not.toBeInTheDocument()
  })

  /**
   * Test 3: Shows empty state when no items
   */
  it('shows empty state when no items are present', () => {
    render(<ItemList {...defaultProps} items={[]} />)

    expect(screen.getByText('No items tracked yet')).toBeInTheDocument()
    expect(screen.getByText(/Add your first product URL/i)).toBeInTheDocument()

    // Should not show table
    expect(screen.queryByText(/Product/)).not.toBeInTheDocument()
  })

  /**
   * Test 4: Handles item selection correctly
   */
  it('handles item selection when row is clicked', async () => {
    const user = userEvent.setup()
    const onItemSelected = jest.fn()

    render(<ItemList {...defaultProps} onItemSelected={onItemSelected} />)

    // Click on first item row
    const firstRow = screen.getByText('Test Product 1').closest('tr')
    expect(firstRow).toBeInTheDocument()
    
    if (firstRow) {
      await user.click(firstRow)
    }

    expect(onItemSelected).toHaveBeenCalledWith(mockItems[0])
  })

  /**
   * Test 5: Highlights selected item correctly
   */
  it('highlights selected item with different background', () => {
    render(<ItemList {...defaultProps} selectedItem={mockItems[0]} />)

    const firstRow = screen.getByText('Test Product 1').closest('tr')
    expect(firstRow).toHaveClass('bg-slate-100', 'dark:bg-slate-900')
  })

  /**
   * Test 6: Shows price drop indicator for items with lower prices
   */
  it('shows price drop indicator for items with price decrease', () => {
    // First item has price drop (35.99 -> 29.99)
    render(<ItemList {...defaultProps} />)

    // Look for price drop indicator (down arrow icon) near the first item's price
    const priceDropIcons = document.querySelectorAll('svg')
    const hasDownArrowIcon = Array.from(priceDropIcons).some(icon => {
      const paths = icon.querySelectorAll('path, polyline, line')
      return Array.from(paths).some(path => 
        path.getAttribute('d')?.includes('12 19') || // Down arrow line
        path.getAttribute('points')?.includes('12 19') // Down arrow polyline
      )
    })
    
    expect(hasDownArrowIcon).toBe(true)
  })

  /**
   * Test 7: Handles delete button click with confirmation
   */
  it('shows confirmation dialog when delete button is clicked', async () => {
    const user = userEvent.setup()
    mockConfirm.mockReturnValue(true)
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), { status: 200 })
    )

    render(<ItemList {...defaultProps} />)

    // Find and click delete button for first item
    const deleteButtons = screen.getAllByTitle('Delete Item')
    await user.click(deleteButtons[0])

    expect(mockConfirm).toHaveBeenCalledWith('Are you sure you want to stop tracking this item?')
  })

  /**
   * Test 8: Calls delete API and notifies parent on successful deletion
   */
  it('calls delete API and notifies parent on successful deletion', async () => {
    const user = userEvent.setup()
    const onItemDeleted = jest.fn()
    
    mockConfirm.mockReturnValue(true)
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), { status: 200 })
    )

    render(<ItemList {...defaultProps} onItemDeleted={onItemDeleted} />)

    // Click delete button for first item
    const deleteButtons = screen.getAllByTitle('Delete Item')
    await user.click(deleteButtons[0])

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/items', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: '1' }),
      })
    })

    await waitFor(() => {
      expect(onItemDeleted).toHaveBeenCalledWith('1')
    })
  })

  /**
   * Test 9: Cancels deletion when user cancels confirmation
   */
  it('cancels deletion when user cancels confirmation', async () => {
    const user = userEvent.setup()
    const onItemDeleted = jest.fn()
    
    mockConfirm.mockReturnValue(false) // User cancels

    render(<ItemList {...defaultProps} onItemDeleted={onItemDeleted} />)

    // Click delete button
    const deleteButtons = screen.getAllByTitle('Delete Item')
    await user.click(deleteButtons[0])

    expect(mockConfirm).toHaveBeenCalled()
    expect(mockFetch).not.toHaveBeenCalled()
    expect(onItemDeleted).not.toHaveBeenCalled()
  })

  /**
   * Test 10: Shows loading spinner during deletion
   */
  it('shows loading spinner during deletion', async () => {
    const user = userEvent.setup()
    
    mockConfirm.mockReturnValue(true)
    
    // Mock a delayed response
    let resolveDelete: (value: any) => void
    const deletePromise = new Promise((resolve) => {
      resolveDelete = resolve
    })
    mockFetch.mockReturnValue(deletePromise)

    render(<ItemList {...defaultProps} />)

    // Click delete button
    const deleteButtons = screen.getAllByTitle('Delete Item')
    await user.click(deleteButtons[0])

    // Should show spinner
    await waitFor(() => {
      expect(document.querySelector('.animate-spin')).toBeInTheDocument()
    })

    // Resolve the promise
    resolveDelete(new Response(JSON.stringify({ success: true }), { status: 200 }))
  })

  /**
   * Test 11: Handles delete API errors gracefully
   */
  it('handles delete API errors gracefully', async () => {
    const user = userEvent.setup()
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {})
    
    mockConfirm.mockReturnValue(true)
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Delete failed' }), { status: 400 })
    )

    render(<ItemList {...defaultProps} />)

    // Click delete button
    const deleteButtons = screen.getAllByTitle('Delete Item')
    await user.click(deleteButtons[0])

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Delete failed')
    })

    alertSpy.mockRestore()
  })

  /**
   * Test 12: Displays images correctly and handles image errors
   */
  it('displays product images and handles missing images', () => {
    render(<ItemList {...defaultProps} />)

    // First item has image
    const image1 = screen.getByAltText('Test Product 1')
    expect(image1).toBeInTheDocument()
    expect(image1).toHaveAttribute('src', 'https://example.com/image1.jpg')

    // Second item has no image (imageUrl is null)
    expect(screen.queryByAltText('Test Product 2')).not.toBeInTheDocument()
  })

  /**
   * Test 13: Prevents event bubbling when delete button is clicked
   */
  it('prevents row selection when delete button is clicked', async () => {
    const user = userEvent.setup()
    const onItemSelected = jest.fn()
    
    mockConfirm.mockReturnValue(false) // Cancel deletion to focus on event handling

    render(<ItemList {...defaultProps} onItemSelected={onItemSelected} />)

    // Click delete button
    const deleteButtons = screen.getAllByTitle('Delete Item')
    await user.click(deleteButtons[0])

    // Row selection should not be called because delete button click should stop propagation
    expect(onItemSelected).not.toHaveBeenCalled()
  })

  /**
   * Test 14: Responsive behavior - store column has correct classes
   */
  it('has responsive classes on store column', () => {
    render(<ItemList {...defaultProps} />)

    // Store header should be hidden on mobile
    const storeHeader = screen.getByText('Store').closest('th')
    expect(storeHeader).toHaveClass('hidden', 'md:table-cell')

    // Store data cells should be hidden on mobile
    const storeCells = screen.getAllByText('example.com')
    const storeCell = storeCells.find(cell => cell.closest('td'))?.closest('td')
    expect(storeCell).toHaveClass('hidden', 'md:table-cell')
  })
})
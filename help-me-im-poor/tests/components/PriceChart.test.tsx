/**
 * Component tests for the PriceChart component functionality.
 * 
 * Why these tests:
 * - Ensures price chart renders correctly with item data
 * - Verifies price information displays properly (current vs previous)
 * - Tests price drop indicators work correctly
 * - Confirms chart handles empty price history gracefully
 * - Validates image display and error handling
 * - Tests responsive canvas behavior
 */

import { render, screen, waitFor } from '@testing-library/react'
import PriceChart from '@/components/PriceChart'
import { Item } from '@/app/(main)/dashboard/page'

// Mock canvas context for testing
const mockGetContext = jest.fn()
const mockCanvas = {
  getContext: mockGetContext,
  width: 0,
  height: 0,
  getBoundingClientRect: () => ({ width: 400, height: 300 })
}

// Mock canvas 2D context methods
const mockContext = {
  clearRect: jest.fn(),
  scale: jest.fn(),
  beginPath: jest.fn(),
  moveTo: jest.fn(),
  lineTo: jest.fn(),
  stroke: jest.fn(),
  fill: jest.fn(),
  arc: jest.fn(),
  closePath: jest.fn(),
  fillText: jest.fn(),
  set strokeStyle(value) { this._strokeStyle = value },
  get strokeStyle() { return this._strokeStyle },
  set fillStyle(value) { this._fillStyle = value },
  get fillStyle() { return this._fillStyle },
  set lineWidth(value) { this._lineWidth = value },
  get lineWidth() { return this._lineWidth },
  set font(value) { this._font = value },
  get font() { return this._font },
  set textAlign(value) { this._textAlign = value },
  get textAlign() { return this._textAlign }
}

// Mock HTMLCanvasElement
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = jest.fn().mockReturnValue(mockContext)
  HTMLCanvasElement.prototype.getBoundingClientRect = jest.fn().mockReturnValue({
    width: 400,
    height: 300,
    top: 0,
    left: 0,
    right: 400,
    bottom: 300
  })
})

describe('PriceChart Component', () => {
  const mockItemWithHistory: Item = {
    id: '1',
    url: 'https://example.com/product1',
    title: 'Test Product with Price History',
    imageUrl: 'https://example.com/image1.jpg',
    store: 'example.com',
    userId: 'user1',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-03T00:00:00Z',
    latestPrice: 25.99,
    priceHistory: [
      { id: 'p1', price: 35.99, createdAt: '2024-01-01T00:00:00Z' },
      { id: 'p2', price: 30.99, createdAt: '2024-01-02T00:00:00Z' },
      { id: 'p3', price: 25.99, createdAt: '2024-01-03T00:00:00Z' }
    ]
  }

  const mockItemWithoutHistory: Item = {
    id: '2',
    url: 'https://example.com/product2',
    title: 'Test Product without Price History',
    imageUrl: null,
    store: 'store.com',
    userId: 'user1',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    latestPrice: 19.99,
    priceHistory: []
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  /**
   * Test 1: Renders item information correctly
   */
  it('renders item information correctly', () => {
    render(<PriceChart item={mockItemWithHistory} />)

    // Check title
    expect(screen.getByText('Test Product with Price History')).toBeInTheDocument()

    // Check store
    expect(screen.getByText('example.com')).toBeInTheDocument()

    // Check current price
    expect(screen.getByText('Current Price')).toBeInTheDocument()
    expect(screen.getByText('$25.99')).toBeInTheDocument()
  })

  /**
   * Test 2: Displays product image when available
   */
  it('displays product image when available', () => {
    render(<PriceChart item={mockItemWithHistory} />)

    const image = screen.getByAltText('Test Product with Price History')
    expect(image).toBeInTheDocument()
    expect(image).toHaveAttribute('src', 'https://example.com/image1.jpg')
  })

  /**
   * Test 3: Handles missing product image gracefully
   */
  it('handles missing product image gracefully', () => {
    render(<PriceChart item={mockItemWithoutHistory} />)

    // Should not render image when imageUrl is null
    expect(screen.queryByAltText('Test Product without Price History')).not.toBeInTheDocument()
  })

  /**
   * Test 4: Shows price drop indicator when price decreased
   */
  it('shows price drop indicator when price decreased', () => {
    render(<PriceChart item={mockItemWithHistory} />)

    // Current price should be green (price dropped from 30.99 to 25.99)
    const currentPrice = screen.getByText('$25.99')
    expect(currentPrice).toHaveClass('text-green-500')

    // Should show previous price
    expect(screen.getByText('Previous')).toBeInTheDocument()
    expect(screen.getByText('$30.99')).toBeInTheDocument()
  })

  /**
   * Test 5: Handles no price drop case correctly
   */
  it('handles no price drop case correctly', () => {
    const itemWithoutDrop: Item = {
      ...mockItemWithHistory,
      latestPrice: 35.99,
      priceHistory: [
        { id: 'p1', price: 30.99, createdAt: '2024-01-01T00:00:00Z' },
        { id: 'p2', price: 35.99, createdAt: '2024-01-02T00:00:00Z' }
      ]
    }

    render(<PriceChart item={itemWithoutDrop} />)

    // Current price should not be green (price increased)
    const currentPrice = screen.getByText('$35.99')
    expect(currentPrice).not.toHaveClass('text-green-500')

    // Should not show previous price section
    expect(screen.queryByText('Previous')).not.toBeInTheDocument()
  })

  /**
   * Test 6: Renders canvas for chart when price history exists
   */
  it('renders canvas for chart when price history exists', () => {
    render(<PriceChart item={mockItemWithHistory} />)

    const canvas = document.querySelector('canvas')
    expect(canvas).toBeInTheDocument()
  })

  /**
   * Test 7: Shows no data message when price history is empty
   */
  it('shows no data message when price history is empty', () => {
    render(<PriceChart item={mockItemWithoutHistory} />)

    expect(screen.getByText('No price history available yet')).toBeInTheDocument()
    
    // Should not render canvas
    expect(document.querySelector('canvas')).not.toBeInTheDocument()
  })

  /**
   * Test 8: Handles null latestPrice gracefully
   */
  it('handles null latestPrice gracefully', () => {
    const itemWithNullPrice: Item = {
      ...mockItemWithHistory,
      latestPrice: null
    }

    render(<PriceChart item={itemWithNullPrice} />)

    expect(screen.getByText('N/A')).toBeInTheDocument()
  })

  /**
   * Test 9: Canvas drawing methods are called when chart renders
   */
  it('calls canvas drawing methods when chart renders', async () => {
    render(<PriceChart item={mockItemWithHistory} />)

    // Wait for useEffect to run
    await waitFor(() => {
      expect(mockContext.clearRect).toHaveBeenCalled()
    })

    // Should call drawing methods
    expect(mockContext.beginPath).toHaveBeenCalled()
    expect(mockContext.stroke).toHaveBeenCalled()
  })

  /**
   * Test 10: Handles resize events properly
   */
  it('handles resize events properly', async () => {
    render(<PriceChart item={mockItemWithHistory} />)

    // Trigger resize event
    const resizeEvent = new Event('resize')
    window.dispatchEvent(resizeEvent)

    // Should call drawing methods again after resize
    await waitFor(() => {
      expect(mockContext.clearRect).toHaveBeenCalledTimes(2) // Initial + resize
    }, { timeout: 200 })
  })

  /**
   * Test 11: Formats dates correctly for chart labels
   */
  it('calls fillText with formatted dates for chart labels', async () => {
    render(<PriceChart item={mockItemWithHistory} />)

    await waitFor(() => {
      expect(mockContext.fillText).toHaveBeenCalled()
    })

    // Should call fillText for price labels and date labels
    const fillTextCalls = (mockContext.fillText as jest.Mock).mock.calls
    expect(fillTextCalls.length).toBeGreaterThan(0)
  })

  /**
   * Test 12: Sets proper canvas dimensions with device pixel ratio
   */
  it('sets proper canvas dimensions with device pixel ratio', async () => {
    // Mock device pixel ratio
    Object.defineProperty(window, 'devicePixelRatio', {
      writable: true,
      value: 2
    })

    render(<PriceChart item={mockItemWithHistory} />)

    await waitFor(() => {
      expect(mockContext.scale).toHaveBeenCalledWith(2, 2)
    })
  })

  /**
   * Test 13: Handles single price entry correctly
   */
  it('handles single price entry correctly', () => {
    const itemWithSinglePrice: Item = {
      ...mockItemWithHistory,
      priceHistory: [
        { id: 'p1', price: 25.99, createdAt: '2024-01-01T00:00:00Z' }
      ]
    }

    render(<PriceChart item={itemWithSinglePrice} />)

    // Should still render the chart
    const canvas = document.querySelector('canvas')
    expect(canvas).toBeInTheDocument()

    // Should not show previous price (need at least 2 entries for comparison)
    expect(screen.queryByText('Previous')).not.toBeInTheDocument()
  })

  /**
   * Test 14: Title truncation with line-clamp class
   */
  it('applies line-clamp class to long titles', () => {
    const itemWithLongTitle: Item = {
      ...mockItemWithHistory,
      title: 'This is a very long product title that should be truncated to prevent layout issues and improve readability'
    }

    render(<PriceChart item={itemWithLongTitle} />)

    const titleElement = screen.getByText(itemWithLongTitle.title)
    expect(titleElement).toHaveClass('line-clamp-2')
  })

  /**
   * Test 15: Image error handling
   */
  it('handles image loading errors', () => {
    render(<PriceChart item={mockItemWithHistory} />)

    const image = screen.getByAltText('Test Product with Price History')
    
    // Simulate image error
    const errorEvent = new Event('error')
    image.dispatchEvent(errorEvent)

    // Image should be hidden after error
    expect(image.style.display).toBe('none')
  })
})
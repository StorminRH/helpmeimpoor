/**
 * Component tests for the MainLayout authentication and navigation functionality.
 * 
 * Why these tests:
 * - Ensures authentication protection works correctly
 * - Verifies proper redirect behavior for unauthenticated users
 * - Tests loading states during authentication check
 * - Confirms logout functionality works
 * - Validates header navigation displays correctly
 */

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import MainLayout from '@/app/(main)/layout'

// Mock the necessary Next.js and auth modules
jest.mock('next-auth/react')
jest.mock('next/navigation')

const mockUseSession = useSession as jest.MockedFunction<typeof useSession>
const mockSignOut = signOut as jest.MockedFunction<typeof signOut>
const mockUseRouter = useRouter as jest.MockedFunction<typeof useRouter>

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  prefetch: jest.fn(),
}

const TestChild = () => <div data-testid="test-content">Test Content</div>

describe('MainLayout Component', () => {
  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks()
    mockUseRouter.mockReturnValue(mockRouter)
  })

  /**
   * Test 1: Shows loading state while checking authentication
   */
  it('shows loading state while checking authentication', () => {
    mockUseSession.mockReturnValue({
      data: null,
      status: 'loading'
    })

    render(
      <MainLayout>
        <TestChild />
      </MainLayout>
    )

    // Check for loading indicator
    expect(screen.getByText(/loading.../i)).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: /loading/i }) || 
           screen.getByTestId('loading-spinner') ||
           document.querySelector('.animate-spin')).toBeInTheDocument()
    
    // Child content should not be rendered
    expect(screen.queryByTestId('test-content')).not.toBeInTheDocument()
  })

  /**
   * Test 2: Redirects unauthenticated users to login
   */
  it('redirects unauthenticated users to login', async () => {
    mockUseSession.mockReturnValue({
      data: null,
      status: 'unauthenticated'
    })

    render(
      <MainLayout>
        <TestChild />
      </MainLayout>
    )

    // Should redirect to login page
    await waitFor(() => {
      expect(mockRouter.push).toHaveBeenCalledWith('/login')
    })

    // Child content should not be rendered
    expect(screen.queryByTestId('test-content')).not.toBeInTheDocument()
  })

  /**
   * Test 3: Renders layout and content for authenticated users
   */
  it('renders layout and content for authenticated users', () => {
    const mockSession = {
      user: {
        id: '1',
        name: 'John Doe',
        email: 'john@example.com'
      },
      expires: '2024-12-31'
    }

    mockUseSession.mockReturnValue({
      data: mockSession,
      status: 'authenticated'
    })

    render(
      <MainLayout>
        <TestChild />
      </MainLayout>
    )

    // Check for header elements
    expect(screen.getByText(/help me/)).toBeInTheDocument()
    expect(screen.getByText(/I'm poor/)).toBeInTheDocument()
    
    // Check for welcome message
    expect(screen.getByText(/welcome, john doe!/i)).toBeInTheDocument()
    
    // Check for logout button
    expect(screen.getByRole('button', { name: /logout/i })).toBeInTheDocument()
    
    // Child content should be rendered
    expect(screen.getByTestId('test-content')).toBeInTheDocument()
  })

  /**
   * Test 4: Shows email when name is not available
   */
  it('shows email when user name is not available', () => {
    const mockSession = {
      user: {
        id: '1',
        email: 'john@example.com'
        // name is undefined
      },
      expires: '2024-12-31'
    }

    mockUseSession.mockReturnValue({
      data: mockSession,
      status: 'authenticated'
    })

    render(
      <MainLayout>
        <TestChild />
      </MainLayout>
    )

    // Should show email when name is not available
    expect(screen.getByText(/welcome, john@example.com!/i)).toBeInTheDocument()
  })

  /**
   * Test 5: Handles logout button click
   */
  it('handles logout button click correctly', async () => {
    const user = userEvent.setup()
    
    const mockSession = {
      user: {
        id: '1',
        name: 'John Doe',
        email: 'john@example.com'
      },
      expires: '2024-12-31'
    }

    mockUseSession.mockReturnValue({
      data: mockSession,
      status: 'authenticated'
    })

    mockSignOut.mockResolvedValue(undefined)

    render(
      <MainLayout>
        <TestChild />
      </MainLayout>
    )

    const logoutButton = screen.getByRole('button', { name: /logout/i })
    
    // Click logout button
    await user.click(logoutButton)

    // Verify signOut was called with correct callback
    expect(mockSignOut).toHaveBeenCalledWith({ callbackUrl: '/' })
  })

  /**
   * Test 6: Header navigation structure and accessibility
   */
  it('has proper header structure and accessibility', () => {
    const mockSession = {
      user: {
        id: '1',
        name: 'John Doe',
        email: 'john@example.com'
      },
      expires: '2024-12-31'
    }

    mockUseSession.mockReturnValue({
      data: mockSession,
      status: 'authenticated'
    })

    render(
      <MainLayout>
        <TestChild />
      </MainLayout>
    )

    // Check header structure
    const header = screen.getByRole('banner') || 
                  document.querySelector('header')
    expect(header).toBeInTheDocument()

    // Check main content area
    const main = screen.getByRole('main') || 
                document.querySelector('main')
    expect(main).toBeInTheDocument()

    // Check that logout button has proper accessibility
    const logoutButton = screen.getByRole('button', { name: /logout/i })
    expect(logoutButton).toHaveAccessibleName()
  })

  /**
   * Test 7: Test responsive behavior with welcome message
   */
  it('hides welcome message on small screens (responsive behavior)', () => {
    const mockSession = {
      user: {
        id: '1',
        name: 'John Doe',
        email: 'john@example.com'
      },
      expires: '2024-12-31'
    }

    mockUseSession.mockReturnValue({
      data: mockSession,
      status: 'authenticated'
    })

    render(
      <MainLayout>
        <TestChild />
      </MainLayout>
    )

    // Welcome message should have responsive class (hidden on small screens)
    const welcomeMessage = screen.getByText(/welcome, john doe!/i)
    expect(welcomeMessage).toHaveClass('hidden', 'sm:block')
  })

  /**
   * Test 8: Proper layout structure with flex classes
   */
  it('has proper layout structure with correct CSS classes', () => {
    const mockSession = {
      user: {
        id: '1',
        name: 'John Doe',
        email: 'john@example.com'
      },
      expires: '2024-12-31'
    }

    mockUseSession.mockReturnValue({
      data: mockSession,
      status: 'authenticated'
    })

    const { container } = render(
      <MainLayout>
        <TestChild />
      </MainLayout>
    )

    // Check that root div has proper flex layout classes
    const rootDiv = container.firstChild as HTMLElement
    expect(rootDiv).toHaveClass('flex', 'flex-col', 'h-screen')

    // Check that main has flex-grow class
    const main = screen.getByRole('main')
    expect(main).toHaveClass('flex-grow', 'overflow-auto')
  })
})
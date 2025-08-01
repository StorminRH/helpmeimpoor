/**
 * Component tests for the Login page form functionality.
 * 
 * Why these tests:
 * - Ensures form validation works correctly
 * - Verifies user input handling and error display
 * - Tests authentication flow without actual API calls
 * - Confirms proper navigation after successful login
 * - Validates accessibility and user experience
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import LoginPage from '@/app/login/page'

// Mock the necessary Next.js and auth modules
jest.mock('next/navigation')
jest.mock('next-auth/react')

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  prefetch: jest.fn(),
}

const mockSignIn = signIn as jest.MockedFunction<typeof signIn>
const mockUseRouter = useRouter as jest.MockedFunction<typeof useRouter>

describe('LoginPage Component', () => {
  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks()
    mockUseRouter.mockReturnValue(mockRouter)
  })

  /**
   * Test 1: Verify the login form renders correctly with all required elements
   */
  it('renders login form with all required elements', () => {
    render(<LoginPage />)
    
    // Check for brand heading
    expect(screen.getByText(/help me/)).toBeInTheDocument()
    expect(screen.getByText(/I'm poor/)).toBeInTheDocument()
    
    // Check for form fields
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    
    // Check for submit button
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
    
    // Check for sign-up link
    expect(screen.getByText(/don't have an account/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /create one here/i })).toBeInTheDocument()
  })

  /**
   * Test 2: Validate form validation for empty fields
   */
  it('shows validation errors for empty fields', async () => {
    const user = userEvent.setup()
    render(<LoginPage />)
    
    const submitButton = screen.getByRole('button', { name: /sign in/i })
    
    // Try to submit empty form
    await user.click(submitButton)
    
    // Check for validation errors
    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument()
      expect(screen.getByText(/password is required/i)).toBeInTheDocument()
    })
  })

  /**
   * Test 3: Validate email format validation
   */
  it('shows error for invalid email format', async () => {
    const user = userEvent.setup()
    render(<LoginPage />)
    
    const emailInput = screen.getByLabelText(/email address/i)
    const submitButton = screen.getByRole('button', { name: /sign in/i })
    
    // Enter invalid email
    await user.type(emailInput, 'invalid-email')
    await user.click(submitButton)
    
    // Check for email format error
    await waitFor(() => {
      expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument()
    })
  })

  /**
   * Test 4: Test successful form submission and authentication
   */
  it('handles successful login submission', async () => {
    const user = userEvent.setup()
    
    // Mock successful sign in
    mockSignIn.mockResolvedValue({
      ok: true,
      error: null,
      status: 200,
      url: null
    })
    
    render(<LoginPage />)
    
    // Fill out form with valid data
    const emailInput = screen.getByLabelText(/email address/i)
    const passwordInput = screen.getByLabelText(/password/i)
    const submitButton = screen.getByRole('button', { name: /sign in/i })
    
    await user.type(emailInput, 'test@example.com')
    await user.type(passwordInput, 'password123')
    await user.click(submitButton)
    
    // Verify NextAuth signIn was called with correct parameters
    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith('credentials', {
        email: 'test@example.com',
        password: 'password123',
        redirect: false,
      })
    })
    
    // Verify redirect to dashboard
    await waitFor(() => {
      expect(mockRouter.push).toHaveBeenCalledWith('/dashboard')
    })
  })

  /**
   * Test 5: Test authentication error handling
   */
  it('handles authentication errors correctly', async () => {
    const user = userEvent.setup()
    
    // Mock failed sign in
    mockSignIn.mockResolvedValue({
      ok: false,
      error: 'CredentialsSignin',
      status: 401,
      url: null
    })
    
    render(<LoginPage />)
    
    // Fill out form
    const emailInput = screen.getByLabelText(/email address/i)
    const passwordInput = screen.getByLabelText(/password/i)
    const submitButton = screen.getByRole('button', { name: /sign in/i })
    
    await user.type(emailInput, 'test@example.com')
    await user.type(passwordInput, 'wrongpassword')
    await user.click(submitButton)
    
    // Check for error message
    await waitFor(() => {
      expect(screen.getByText(/invalid email or password/i)).toBeInTheDocument()
    })
    
    // Verify no redirect occurred
    expect(mockRouter.push).not.toHaveBeenCalled()
  })

  /**
   * Test 6: Test loading state during submission
   */
  it('shows loading state during form submission', async () => {
    const user = userEvent.setup()
    
    // Mock a delayed sign in response
    let resolveSignIn: (value: any) => void
    const signInPromise = new Promise((resolve) => {
      resolveSignIn = resolve
    })
    mockSignIn.mockReturnValue(signInPromise)
    
    render(<LoginPage />)
    
    // Fill and submit form
    const emailInput = screen.getByLabelText(/email address/i)
    const passwordInput = screen.getByLabelText(/password/i)
    const submitButton = screen.getByRole('button', { name: /sign in/i })
    
    await user.type(emailInput, 'test@example.com')
    await user.type(passwordInput, 'password123')
    await user.click(submitButton)
    
    // Check for loading state
    await waitFor(() => {
      expect(screen.getByText(/signing in.../i)).toBeInTheDocument()
    })
    
    // Check that button is disabled
    expect(submitButton).toBeDisabled()
    
    // Resolve the promise to complete the test
    resolveSignIn({ ok: true, error: null })
  })

  /**
   * Test 7: Test that errors clear when user starts typing
   */
  it('clears field errors when user starts typing', async () => {
    const user = userEvent.setup()
    render(<LoginPage />)
    
    const emailInput = screen.getByLabelText(/email address/i)
    const submitButton = screen.getByRole('button', { name: /sign in/i })
    
    // Submit empty form to generate errors
    await user.click(submitButton)
    
    // Verify error appears
    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument()
    })
    
    // Start typing in email field
    await user.type(emailInput, 'test')
    
    // Verify error disappears
    await waitFor(() => {
      expect(screen.queryByText(/email is required/i)).not.toBeInTheDocument()
    })
  })

  /**
   * Test 8: Test form accessibility
   */
  it('has proper form labeling and accessibility', () => {
    render(<LoginPage />)
    
    // Check that form inputs have proper labels
    const emailInput = screen.getByLabelText(/email address/i)
    const passwordInput = screen.getByLabelText(/password/i)
    
    expect(emailInput).toHaveAttribute('type', 'email')
    expect(emailInput).toHaveAttribute('autoComplete', 'email')
    expect(passwordInput).toHaveAttribute('type', 'password')
    expect(passwordInput).toHaveAttribute('autoComplete', 'current-password')
    
    // Check for proper form structure
    const form = screen.getByRole('form', { name: /sign in/i }) || 
                 emailInput.closest('form')
    expect(form).toBeInTheDocument()
  })
})
/**
 * Component tests for the Sign-up page form functionality.
 * 
 * Why these tests:
 * - Ensures registration form validation works correctly
 * - Verifies password confirmation matching
 * - Tests successful registration flow with auto-login
 * - Confirms error handling for registration failures
 * - Validates form accessibility and user experience
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import SignUpPage from '@/app/sign-up/page'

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

// Mock fetch for registration API calls
const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>

describe('SignUpPage Component', () => {
  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks()
    mockUseRouter.mockReturnValue(mockRouter)
  })

  /**
   * Test 1: Verify the sign-up form renders correctly with all required elements
   */
  it('renders sign-up form with all required elements', () => {
    render(<SignUpPage />)
    
    // Check for brand heading
    expect(screen.getByText(/help me/)).toBeInTheDocument()
    expect(screen.getByText(/I'm poor/)).toBeInTheDocument()
    
    // Check for all form fields
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument()
    
    // Check for submit button
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument()
    
    // Check for login link
    expect(screen.getByText(/already have an account/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /sign in here/i })).toBeInTheDocument()
  })

  /**
   * Test 2: Validate form validation for empty fields
   */
  it('shows validation errors for empty fields', async () => {
    const user = userEvent.setup()
    render(<SignUpPage />)
    
    const submitButton = screen.getByRole('button', { name: /create account/i })
    
    // Try to submit empty form
    await user.click(submitButton)
    
    // Check for validation errors
    await waitFor(() => {
      expect(screen.getByText(/name is required/i)).toBeInTheDocument()
      expect(screen.getByText(/email is required/i)).toBeInTheDocument()
      expect(screen.getByText(/password is required/i)).toBeInTheDocument()
    })
  })

  /**
   * Test 3: Validate password confirmation matching
   */
  it('shows error when passwords do not match', async () => {
    const user = userEvent.setup()
    render(<SignUpPage />)
    
    const passwordInput = screen.getByLabelText(/^password$/i)
    const confirmPasswordInput = screen.getByLabelText(/confirm password/i)
    const submitButton = screen.getByRole('button', { name: /create account/i })
    
    // Enter mismatched passwords
    await user.type(passwordInput, 'password123')
    await user.type(confirmPasswordInput, 'differentpassword')
    await user.click(submitButton)
    
    // Check for password mismatch error
    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument()
    })
  })

  /**
   * Test 4: Validate password length requirement
   */
  it('shows error for password too short', async () => {
    const user = userEvent.setup()
    render(<SignUpPage />)
    
    const passwordInput = screen.getByLabelText(/^password$/i)
    const submitButton = screen.getByRole('button', { name: /create account/i })
    
    // Enter short password
    await user.type(passwordInput, '123')
    await user.click(submitButton)
    
    // Check for password length error
    await waitFor(() => {
      expect(screen.getByText(/password must be at least 6 characters/i)).toBeInTheDocument()
    })
  })

  /**
   * Test 5: Test successful registration and auto-login
   */
  it('handles successful registration with auto-login', async () => {
    const user = userEvent.setup()
    
    // Mock successful registration API response
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    )
    
    // Mock successful auto-login
    mockSignIn.mockResolvedValue({
      ok: true,
      error: null,
      status: 200,
      url: null
    })
    
    render(<SignUpPage />)
    
    // Fill out form with valid data
    const nameInput = screen.getByLabelText(/full name/i)
    const emailInput = screen.getByLabelText(/email address/i)
    const passwordInput = screen.getByLabelText(/^password$/i)
    const confirmPasswordInput = screen.getByLabelText(/confirm password/i)
    const submitButton = screen.getByRole('button', { name: /create account/i })
    
    await user.type(nameInput, 'John Doe')
    await user.type(emailInput, 'john@example.com')
    await user.type(passwordInput, 'password123')
    await user.type(confirmPasswordInput, 'password123')
    await user.click(submitButton)
    
    // Verify registration API was called
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123',
        }),
      })
    })
    
    // Verify auto-login was attempted
    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith('credentials', {
        email: 'john@example.com',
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
   * Test 6: Test registration error handling
   */
  it('handles registration errors correctly', async () => {
    const user = userEvent.setup()
    
    // Mock failed registration API response
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'User already exists' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    )
    
    render(<SignUpPage />)
    
    // Fill out form
    const nameInput = screen.getByLabelText(/full name/i)
    const emailInput = screen.getByLabelText(/email address/i)
    const passwordInput = screen.getByLabelText(/^password$/i)
    const confirmPasswordInput = screen.getByLabelText(/confirm password/i)
    const submitButton = screen.getByRole('button', { name: /create account/i })
    
    await user.type(nameInput, 'John Doe')
    await user.type(emailInput, 'existing@example.com')  
    await user.type(passwordInput, 'password123')
    await user.type(confirmPasswordInput, 'password123')
    await user.click(submitButton)
    
    // Check for error message
    await waitFor(() => {
      expect(screen.getByText(/user already exists/i)).toBeInTheDocument()
    })
    
    // Verify no redirect occurred
    expect(mockRouter.push).not.toHaveBeenCalled()
  })

  /**
   * Test 7: Test loading state during submission
   */
  it('shows loading state during form submission', async () => {
    const user = userEvent.setup()
    
    // Mock a delayed response
    let resolveFetch: (value: any) => void
    const fetchPromise = new Promise((resolve) => {
      resolveFetch = resolve
    })
    mockFetch.mockReturnValue(fetchPromise)
    
    render(<SignUpPage />)
    
    // Fill and submit form
    const nameInput = screen.getByLabelText(/full name/i)
    const emailInput = screen.getByLabelText(/email address/i)
    const passwordInput = screen.getByLabelText(/^password$/i)
    const confirmPasswordInput = screen.getByLabelText(/confirm password/i)
    const submitButton = screen.getByRole('button', { name: /create account/i })
    
    await user.type(nameInput, 'John Doe')
    await user.type(emailInput, 'john@example.com')
    await user.type(passwordInput, 'password123')
    await user.type(confirmPasswordInput, 'password123')
    await user.click(submitButton)
    
    // Check for loading state
    await waitFor(() => {
      expect(screen.getByText(/creating account.../i)).toBeInTheDocument()
    })
    
    // Check that button is disabled
    expect(submitButton).toBeDisabled()
    
    // Resolve the promise to complete the test
    resolveFetch(new Response(JSON.stringify({ success: true }), { status: 200 }))
  })

  /**
   * Test 8: Test that errors clear when user starts typing
   */
  it('clears field errors when user starts typing', async () => {
    const user = userEvent.setup()
    render(<SignUpPage />)
    
    const nameInput = screen.getByLabelText(/full name/i)
    const submitButton = screen.getByRole('button', { name: /create account/i })
    
    // Submit empty form to generate errors
    await user.click(submitButton)
    
    // Verify error appears
    await waitFor(() => {
      expect(screen.getByText(/name is required/i)).toBeInTheDocument()
    })
    
    // Start typing in name field
    await user.type(nameInput, 'John')
    
    // Verify error disappears
    await waitFor(() => {
      expect(screen.queryByText(/name is required/i)).not.toBeInTheDocument()
    })
  })

  /**
   * Test 9: Test email format validation
   */
  it('validates email format correctly', async () => {
    const user = userEvent.setup()
    render(<SignUpPage />)
    
    const emailInput = screen.getByLabelText(/email address/i)
    const submitButton = screen.getByRole('button', { name: /create account/i })
    
    // Enter invalid email
    await user.type(emailInput, 'invalid-email')
    await user.click(submitButton)
    
    // Check for email format error
    await waitFor(() => {
      expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument()
    })
  })
})
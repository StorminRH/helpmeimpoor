/**
 * Jest setup file for configuring testing environment.
 * 
 * Why these configurations:
 * - @testing-library/jest-dom provides custom matchers for DOM testing
 * - NextAuth.js mocking prevents authentication calls during testing
 * - Global fetch mocking for API calls in tests
 * - Consistent test environment setup
 */

// Extend Jest matchers with @testing-library/jest-dom
import '@testing-library/jest-dom'

// Mock NextAuth.js to prevent real authentication during tests
jest.mock('next-auth/react', () => ({
  useSession: jest.fn(() => ({
    data: null,
    status: 'unauthenticated'
  })),
  signIn: jest.fn(),
  signOut: jest.fn(),
  SessionProvider: ({ children }) => children,
}))

// Mock Next.js router to prevent navigation during tests
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
  })),
  useSearchParams: jest.fn(() => new URLSearchParams()),
  usePathname: jest.fn(() => '/'),
}))

// Mock global fetch for API call testing
global.fetch = jest.fn()

// Reset all mocks before each test
beforeEach(() => {
  jest.clearAllMocks()
})
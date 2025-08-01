import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/password'
import { validateEmail, validatePassword, validateTextInput, sanitizeInput } from '@/lib/validation'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate and sanitize input
    const nameValidation = validateTextInput(body.name, { 
      maxLength: 100, 
      minLength: 1, 
      fieldName: 'Name' 
    })
    const emailValidation = validateEmail(body.email)
    const passwordValidation = validatePassword(body.password)
    
    // Collect all validation errors
    const allErrors: string[] = []
    if (!nameValidation.isValid) allErrors.push(...nameValidation.errors)
    if (!emailValidation.isValid) allErrors.push(...emailValidation.errors)
    if (!passwordValidation.isValid) allErrors.push(...passwordValidation.errors)
    
    if (allErrors.length > 0) {
      return NextResponse.json(
        { error: 'Validation failed', details: allErrors },
        { status: 400 }
      )
    }
    
    // Sanitize inputs
    const sanitizedName = sanitizeInput(body.name).substring(0, 100)
    const sanitizedEmail = body.email.toLowerCase().trim()
    
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: sanitizedEmail }
    })
    
    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      )
    }
    
    // Hash password
    const hashedPassword = await hashPassword(body.password)
    
    // Create user
    const user = await prisma.user.create({
      data: {
        name: sanitizedName,
        email: sanitizedEmail,
        password: hashedPassword,
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
      }
    })
    
    return NextResponse.json({
      message: 'User created successfully',
      user
    }, { status: 201 })
    
  } catch (error) {
    console.error('Registration error:', error)
    
    // Don't expose internal errors in production
    const errorMessage = process.env.NODE_ENV === 'development' 
      ? error instanceof Error ? error.message : 'Unknown error'
      : 'Internal server error'
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}
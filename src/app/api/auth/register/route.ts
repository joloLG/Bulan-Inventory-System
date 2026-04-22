import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, contact_number, department_id, password } = body

    if (!name || !email || !password || !department_id) {
      return NextResponse.json(
        { error: 'All required fields must be filled' },
        { status: 400 }
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long' },
        { status: 400 }
      )
    }

    const authClient = createClient()
    const adminClient = createAdminClient()

    // Create auth user with profile data stored in metadata
    // User profile will be created only after email confirmation
    const { data: authData, error: authError } = await authClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          contact_number,
          department_id,
          role: 'user',
          // Store profile data in metadata for later use during confirmation
          profile_data: {
            name,
            email,
            contact_number,
            department_id,
            role: 'user',
            status: 'active'
          }
        }
      }
    })

    if (authError) {
      console.error('Auth error:', authError)
      return NextResponse.json(
        { error: authError.message },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { 
        message: 'Registration successful! Please check your email to verify your account. Your profile will be created automatically after email confirmation.',
        user: {
          id: authData.user?.id,
          email: authData.user?.email,
          email_confirmed_at: authData.user?.email_confirmed_at
        }
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

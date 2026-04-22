import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token, refresh_token } = body

    if (!token) {
      return NextResponse.json(
        { error: 'Confirmation token is required' },
        { status: 400 }
      )
    }

    const adminClient = createAdminClient()

    // Verify the token and get the user
    const { data: { user }, error: verifyError } = await adminClient.auth.getUser(token)

    if (verifyError || !user) {
      console.error('Token verification error:', verifyError)
      return NextResponse.json(
        { error: 'Invalid or expired confirmation token' },
        { status: 400 }
      )
    }

    // Check if user profile already exists
    const { data: existingUser, error: checkError } = await adminClient
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single()

    if (checkError && checkError.code !== 'PGRST116') { // PGRST116 is "not found"
      console.error('Error checking existing user:', checkError)
      return NextResponse.json(
        { error: 'Error checking user profile' },
        { status: 500 }
      )
    }

    // If user profile already exists, just return success
    if (existingUser) {
      return NextResponse.json(
        { message: 'Email confirmed successfully', user: existingUser },
        { status: 200 }
      )
    }

    // Create user profile since email is confirmed
    const userMetadata = user.user_metadata || {}
    const { data: newUserData, error: createUserError } = await adminClient
      .from('users')
      .insert([{
        id: user.id,
        name: userMetadata.name || user.email?.split('@')[0] || 'Unknown',
        email: user.email || '',
        contact_number: userMetadata.contact_number || '',
        department_id: userMetadata.department_id || null,
        role: userMetadata.role || 'user',
        status: 'active'
      }])
      .select()
      .single()

    if (createUserError) {
      console.error('Error creating user profile:', createUserError)
      return NextResponse.json(
        { error: 'Failed to create user profile after email confirmation' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { 
        message: 'Email confirmed and user profile created successfully',
        user: newUserData
      },
      { status: 201 }
    )

  } catch (error) {
    console.error('Unexpected error in email confirmation:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Handle GET requests for email confirmation via URL
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')
    const refresh_token = searchParams.get('refresh_token')

    if (!token) {
      return NextResponse.json(
        { error: 'Confirmation token is required' },
        { status: 400 }
      )
    }

    const adminClient = createAdminClient()

    // Verify the token and get the user
    const { data: { user }, error: verifyError } = await adminClient.auth.getUser(token)

    if (verifyError || !user) {
      console.error('Token verification error:', verifyError)
      return NextResponse.redirect(
        new URL('/login?error=invalid_token', request.url)
      )
    }

    // Check if user profile already exists
    const { data: existingUser, error: checkError } = await adminClient
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single()

    if (checkError && checkError.code !== 'PGRST116') { // PGRST116 is "not found"
      console.error('Error checking existing user:', checkError)
      return NextResponse.redirect(
        new URL('/login?error=profile_check_failed', request.url)
      )
    }

    // If user profile already exists, redirect to login with success
    if (existingUser) {
      return NextResponse.redirect(
        new URL('/login?message=email_confirmed', request.url)
      )
    }

    // Create user profile since email is confirmed
    const userMetadata = user.user_metadata || {}
    const { data: newUserData, error: createUserError } = await adminClient
      .from('users')
      .insert([{
        id: user.id,
        name: userMetadata.name || user.email?.split('@')[0] || 'Unknown',
        email: user.email || '',
        contact_number: userMetadata.contact_number || '',
        department_id: userMetadata.department_id || null,
        role: userMetadata.role || 'user',
        status: 'active'
      }])
      .select()
      .single()

    if (createUserError) {
      console.error('Error creating user profile:', createUserError)
      return NextResponse.redirect(
        new URL('/login?error=profile_creation_failed', request.url)
      )
    }

    return NextResponse.redirect(
      new URL('/login?message=email_confirmed&profile_created=true', request.url)
    )

  } catch (error) {
    console.error('Unexpected error in email confirmation:', error)
    return NextResponse.redirect(
      new URL('/login?error=server_error', request.url)
    )
  }
}

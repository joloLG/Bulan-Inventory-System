import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId } = body

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    const adminClient = createAdminClient()

    // Get user from auth system
    const { data: authUser, error: authError } = await adminClient.auth.admin.getUserById(userId)

    if (authError || !authUser?.user) {
      return NextResponse.json(
        { error: 'User not found in auth system' },
        { status: 404 }
      )
    }

    // Check if user profile already exists
    const { data: existingUser, error: checkError } = await adminClient
      .from('users')
      .select('*')
      .eq('id', userId)
      .single()

    if (checkError && checkError.code !== 'PGRST116') {
      return NextResponse.json(
        { error: 'Error checking existing user', details: checkError },
        { status: 500 }
      )
    }

    if (existingUser) {
      return NextResponse.json({
        message: 'User profile already exists',
        user: existingUser
      })
    }

    // Extract profile data from user metadata
    const userMetadata = authUser.user.user_metadata || {}
    const profileData = userMetadata.profile_data || {
      name: userMetadata.name || authUser.user.email?.split('@')[0] || 'Unknown',
      email: authUser.user.email || '',
      contact_number: userMetadata.contact_number || '',
      department_id: userMetadata.department_id || null,
      role: userMetadata.role || 'user',
      status: 'active'
    }

    // Create user profile
    const { data: newUserData, error: createUserError } = await adminClient
      .from('users')
      .insert([{
        id: userId,
        name: profileData.name,
        email: profileData.email,
        contact_number: profileData.contact_number,
        department_id: profileData.department_id,
        role: profileData.role,
        status: profileData.status
      }])
      .select()
      .single()

    if (createUserError) {
      return NextResponse.json(
        { error: 'Failed to create user profile', details: createUserError },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'User profile created successfully',
      user: newUserData
    })

  } catch (error) {
    console.error('Create user profile error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error },
      { status: 500 }
    )
  }
}

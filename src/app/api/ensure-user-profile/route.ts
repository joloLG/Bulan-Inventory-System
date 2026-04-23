import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, email, userMetadata } = body

    if (!userId || !email) {
      return NextResponse.json(
        { error: 'User ID and email are required' },
        { status: 400 }
      )
    }

    const adminClient = createAdminClient()

    // Check if user profile already exists
    const { data: existingUser, error: checkError } = await adminClient
      .from('users')
      .select('*')
      .eq('id', userId)
      .single()

    if (checkError && checkError.code !== 'PGRST116') {
      console.error('Error checking existing user:', checkError)
      return NextResponse.json(
        { error: 'Database error while checking user', details: checkError },
        { status: 500 }
      )
    }

    // Prepare user profile data
    const profileData = {
      id: userId,
      name: userMetadata?.name || email.split('@')[0] || 'Unknown',
      email: email,
      contact_number: userMetadata?.contact_number || '',
      department_id: userMetadata?.department_id || null,
      role: existingUser?.role || userMetadata?.role || 'user',
      status: 'active',
      updated_at: new Date().toISOString()
    }

    let result
    let operation: 'created' | 'updated'

    if (existingUser) {
      // Update existing user profile
      const { data: updatedUser, error: updateError } = await adminClient
        .from('users')
        .update(profileData)
        .eq('id', userId)
        .select()
        .single()

      if (updateError) {
        console.error('Error updating user profile:', updateError)
        return NextResponse.json(
          { error: 'Failed to update user profile', details: updateError },
          { status: 500 }
        )
      }

      result = updatedUser
      operation = 'updated'
      console.log(`✅ User profile updated successfully for user: ${userId}`)
    } else {
      // Create new user profile
      const { data: newUser, error: createError } = await adminClient
        .from('users')
        .insert({
          ...profileData,
          created_at: new Date().toISOString()
        })
        .select()
        .single()

      if (createError) {
        console.error('Error creating user profile:', createError)
        return NextResponse.json(
          { error: 'Failed to create user profile', details: createError },
          { status: 500 }
        )
      }

      result = newUser
      operation = 'created'
      console.log(`✅ User profile created successfully for user: ${userId}`)
    }

    return NextResponse.json({
      success: true,
      operation,
      message: `User profile ${operation} successfully`,
      user: {
        id: result.id,
        email: result.email,
        name: result.name,
        role: result.role,
        contact_number: result.contact_number,
        department_id: result.department_id,
        status: result.status
      }
    })

  } catch (error) {
    console.error('Ensure user profile error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error },
      { status: 500 }
    )
  }
}

// GET endpoint to check if user profile exists
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    const adminClient = createAdminClient()

    const { data: user, error } = await adminClient
      .from('users')
      .select('*')
      .eq('id', userId)
      .single()

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching user profile:', error)
      return NextResponse.json(
        { error: 'Database error', details: error },
        { status: 500 }
      )
    }

    return NextResponse.json({
      exists: !!user,
      user: user || null
    })

  } catch (error) {
    console.error('Get user profile error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error },
      { status: 500 }
    )
  }
}

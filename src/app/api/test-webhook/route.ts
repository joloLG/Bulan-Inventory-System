import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

export async function GET() {
  try {
    const adminClient = createAdminClient()
    
    // Test webhook functionality by manually creating a user profile
    // This simulates what would happen when the webhook is triggered
    
    const testUserData = {
      id: 'test-user-id',
      name: 'Test User',
      email: 'test@example.com',
      contact_number: '1234567890',
      department_id: null,
      role: 'user',
      status: 'active'
    }
    
    // First, check if user exists
    const { data: existingUser, error: checkError } = await adminClient
      .from('users')
      .select('*')
      .eq('id', testUserData.id)
      .single()
    
    if (checkError && checkError.code !== 'PGRST116') {
      return NextResponse.json(
        { error: 'Error checking existing user', details: checkError },
        { status: 500 }
      )
    }
    
    if (existingUser) {
      return NextResponse.json({
        message: 'Test user already exists',
        user: existingUser
      })
    }
    
    // Create test user profile
    const { data: newUserData, error: createUserError } = await adminClient
      .from('users')
      .insert([testUserData])
      .select()
      .single()
    
    if (createUserError) {
      return NextResponse.json(
        { error: 'Failed to create test user', details: createUserError },
        { status: 500 }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Webhook simulation successful',
      user: newUserData
    })
    
  } catch (error) {
    console.error('Test webhook error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error },
      { status: 500 }
    )
  }
}

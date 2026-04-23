// Test endpoint to debug registration issues
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    console.log('🔍 Test endpoint called')
    
    const body = await request.json()
    console.log('📝 Request body:', body)
    
    const { email, password, name } = body
    
    if (!email || !password) {
      console.log('❌ Missing required fields')
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }
    
    console.log('🔧 Creating admin client...')
    const adminClient = createAdminClient()
    
    // Test simple user creation in auth
    console.log('👤 Creating auth user...')
    const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: email,
      user_metadata: {
        name: name || 'Test User',
        role: 'user'
      }
    })
    
    if (authError) {
      console.error('❌ Auth creation error:', authError)
      return NextResponse.json(
        { error: 'Auth creation failed: ' + authError.message },
        { status: 500 }
      )
    }
    
    console.log('✅ Auth user created:', authData.user?.id)
    
    // Test direct profile creation
    console.log('📋 Creating user profile...')
    const { data: profileData, error: profileError } = await adminClient
      .from('users')
      .insert({
        id: authData.user!.id,
        email: email,
        name: name || 'Test User',
        role: 'user',
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single()
    
    if (profileError) {
      console.error('❌ Profile creation error:', profileError)
      return NextResponse.json(
        { error: 'Profile creation failed: ' + profileError.message },
        { status: 500 }
      )
    }
    
    console.log('✅ Profile created:', profileData)
    
    return NextResponse.json({
      success: true,
      message: 'Test registration successful',
      user: authData.user,
      profile: profileData
    })
    
  } catch (error) {
    console.error('💥 Unexpected error:', error)
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    )
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

export async function GET() {
  try {
    const adminClient = createAdminClient()
    
    // Test 1: Check if we can access auth users
    console.log('Testing auth user access...')
    const { data: authUsers, error: authError } = await adminClient.auth.admin.listUsers()
    
    if (authError) {
      return NextResponse.json({
        error: 'Failed to access auth users',
        details: authError
      }, { status: 500 })
    }
    
    console.log('Found auth users:', authUsers?.users?.length || 0)
    
    // Test 2: Check database users
    console.log('Testing database user access...')
    const { data: dbUsers, error: dbError } = await adminClient
      .from('users')
      .select('*')
    
    if (dbError) {
      return NextResponse.json({
        error: 'Failed to access database users',
        details: dbError
      }, { status: 500 })
    }
    
    console.log('Found database users:', dbUsers?.length || 0)
    
    // Test 3: Check environment variables
    const envCheck = {
      SUPABASE_URL: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      SUPABASE_ANON_KEY: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      SUPABASE_WEBHOOK_SECRET: !!process.env.SUPABASE_WEBHOOK_SECRET
    }
    
    // Test 4: Try to create a test user profile
    console.log('Testing profile creation...')
    // Generate a proper UUID for testing
    const testUserId = crypto.randomUUID()
    
    const { data: testProfile, error: testError } = await adminClient
      .from('users')
      .insert([{
        id: testUserId,
        name: 'Test Webhook User',
        email: `test-${testUserId}@example.com`,
        contact_number: '1234567890',
        department_id: null,
        role: 'user',
        status: 'active'
      }])
      .select()
      .single()
    
    if (testError) {
      return NextResponse.json({
        error: 'Failed to create test profile',
        details: testError
      }, { status: 500 })
    }
    
    // Clean up test user
    await adminClient
      .from('users')
      .delete()
      .eq('id', testUserId)
    
    return NextResponse.json({
      success: true,
      message: 'Webhook debug tests passed',
      results: {
        authUsersCount: authUsers?.users?.length || 0,
        databaseUsersCount: dbUsers?.length || 0,
        environmentVariables: envCheck,
        testProfileCreated: !!testProfile,
        recentAuthUsers: authUsers?.users?.slice(0, 3).map(u => ({
          id: u.id,
          email: u.email,
          email_confirmed: !!u.email_confirmed_at,
          created_at: u.created_at
        })) || []
      }
    })
    
  } catch (error) {
    console.error('Webhook debug error:', error)
    return NextResponse.json({
      error: 'Debug test failed',
      details: error
    }, { status: 500 })
  }
}

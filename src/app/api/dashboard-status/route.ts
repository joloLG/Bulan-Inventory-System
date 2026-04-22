import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

export async function GET() {
  try {
    const adminClient = createAdminClient()
    
    // Get overall system status
    const [
      departmentsResult,
      usersResult,
      categoriesResult,
      itemsResult,
      locationsResult
    ] = await Promise.all([
      adminClient.from('departments').select('id, name').limit(10),
      adminClient.from('users').select('id, email, name, role, status, created_at').limit(10),
      adminClient.from('categories').select('id, name, user_id').limit(10),
      adminClient.from('items').select('id, name, user_id, quantity').limit(10),
      adminClient.from('locations').select('id, name, user_id').limit(10)
    ])

    const status = {
      database: 'connected',
      tables: {
        departments: {
          count: departmentsResult.data?.length || 0,
          status: departmentsResult.error ? 'error' : 'ok',
          error: departmentsResult.error?.message
        },
        users: {
          count: usersResult.data?.length || 0,
          status: usersResult.error ? 'error' : 'ok',
          error: usersResult.error?.message,
          sample: usersResult.data?.map(u => ({
            id: u.id,
            email: u.email,
            name: u.name,
            role: u.role,
            status: u.status,
            created_at: u.created_at
          }))
        },
        categories: {
          count: categoriesResult.data?.length || 0,
          status: categoriesResult.error ? 'error' : 'ok',
          error: categoriesResult.error?.message
        },
        items: {
          count: itemsResult.data?.length || 0,
          status: itemsResult.error ? 'error' : 'ok',
          error: itemsResult.error?.message
        },
        locations: {
          count: locationsResult.data?.length || 0,
          status: locationsResult.error ? 'error' : 'ok',
          error: locationsResult.error?.message
        }
      },
      summary: {
        totalUsers: usersResult.data?.length || 0,
        activeUsers: usersResult.data?.filter(u => u.status === 'active').length || 0,
        totalItems: itemsResult.data?.length || 0,
        totalCategories: categoriesResult.data?.length || 0
      }
    }

    // Check if we have test data
    const hasTestData = status.summary.totalUsers > 0
    
    return NextResponse.json({
      success: true,
      message: hasTestData 
        ? 'Database is ready with test data' 
        : 'Database is connected but no test data found',
      status,
      recommendations: hasTestData ? [
        'You can now test the user dashboard',
        'Try logging in with an existing user',
        'Or register a new user to test the full flow'
      ] : [
        'Create a test user to verify dashboard functionality',
        'Use the registration page to create a new user',
        'Check email confirmation workflow'
      ]
    })

  } catch (error) {
    console.error('Dashboard status check error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to check dashboard status',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

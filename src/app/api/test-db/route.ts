import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    const adminClient = createAdminClient()
    
    // Test basic database connection
    const { data: departments, error: departmentsError } = await adminClient
      .from('departments')
      .select('id, name')
      .limit(1)

    if (departmentsError) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Database connection failed', 
          details: departmentsError.message 
        },
        { status: 500 }
      )
    }

    // Test users table
    const { data: users, error: usersError } = await adminClient
      .from('users')
      .select('id, email, name, role')
      .limit(5)

    if (usersError) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Users table access failed', 
          details: usersError.message 
        },
        { status: 500 }
      )
    }

    // Test categories table
    const { data: categories, error: categoriesError } = await adminClient
      .from('categories')
      .select('id, name, user_id')
      .limit(5)

    if (categoriesError) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Categories table access failed', 
          details: categoriesError.message 
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Database connection successful',
      data: {
        departmentsCount: departments?.length || 0,
        usersCount: users?.length || 0,
        categoriesCount: categories?.length || 0,
        sampleData: {
          departments,
          users,
          categories
        }
      }
    })

  } catch (error) {
    console.error('Database test error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Database test failed', 
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json({
        success: false,
        error: 'User ID is required for dashboard test',
        usage: 'Use /api/test-dashboard?userId=YOUR_USER_ID'
      }, { status: 400 })
    }

    console.log('Testing dashboard functionality for user:', userId)

    // Test regular client (with RLS)
    const client = createClient()
    
    // Test admin client (bypasses RLS)
    const adminClient = createAdminClient()

    const results: any = {
      user: userId,
      tests: {},
      summary: { passed: 0, failed: 0, warnings: 0 }
    }

    // Test 1: Check if user exists in auth system
    try {
      const { data: authUser, error: authError } = await client.auth.getUser(userId)
      if (authError) throw authError
      
      results.tests.auth = {
        status: 'passed',
        message: 'User exists in auth system',
        data: {
          id: authUser.user?.id,
          email: authUser.user?.email,
          emailConfirmed: !!authUser.user?.email_confirmed_at
        }
      }
      results.summary.passed++
    } catch (error) {
      results.tests.auth = {
        status: 'failed',
        message: 'Auth user check failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
      results.summary.failed++
    }

    // Test 2: Check if user profile exists
    try {
      const { data: userProfile, error: profileError } = await adminClient
        .from('users')
        .select('*')
        .eq('id', userId)
        .single()

      if (profileError) {
        if (profileError.code === 'PGRST116') {
          results.tests.profile = {
            status: 'warning',
            message: 'User profile not found - user may not have confirmed email',
            error: profileError.message
          }
          results.summary.warnings++
        } else {
          throw profileError
        }
      } else {
        results.tests.profile = {
          status: 'passed',
          message: 'User profile found',
          data: {
            name: userProfile.name,
            email: userProfile.email,
            role: userProfile.role,
            status: userProfile.status
          }
        }
        results.summary.passed++
      }
    } catch (error) {
      results.tests.profile = {
        status: 'failed',
        message: 'Profile check failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
      results.summary.failed++
    }

    // Test 3: Test basic data access (categories)
    try {
      const { data: categories, error: categoriesError } = await client
        .from('categories')
        .select('*')
        .eq('user_id', userId)
        .limit(5)

      if (categoriesError) throw categoriesError

      results.tests.categories = {
        status: 'passed',
        message: `Found ${categories?.length || 0} categories`,
        data: categories
      }
      results.summary.passed++
    } catch (error) {
      results.tests.categories = {
        status: 'failed',
        message: 'Categories access failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
      results.summary.failed++
    }

    // Test 4: Test items access
    try {
      const { data: items, error: itemsError } = await client
        .from('items')
        .select('*')
        .eq('user_id', userId)
        .limit(5)

      if (itemsError) throw itemsError

      results.tests.items = {
        status: 'passed',
        message: `Found ${items?.length || 0} items`,
        data: items
      }
      results.summary.passed++
    } catch (error) {
      results.tests.items = {
        status: 'failed',
        message: 'Items access failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
      results.summary.failed++
    }

    // Test 5: Test full dashboard query (like the real dashboard)
    try {
      const [
        categoriesData,
        itemClassesData,
        locationsData,
        itemsData,
        borrowersData,
        borrowTransactionsData,
        itemGiveawaysData
      ] = await Promise.all([
        client.from('categories').select('*').eq('user_id', userId).order('created_at'),
        client.from('item_classes').select('*').eq('user_id', userId).order('created_at'),
        client.from('locations').select('*').eq('user_id', userId).order('created_at'),
        client.from('items').select('*').eq('user_id', userId).order('created_at'),
        client.from('borrowers').select('*').eq('user_id', userId).order('created_at'),
        client.from('borrow_transactions').select('*').eq('user_id', userId).order('created_at'),
        client.from('item_giveaways').select('*').eq('user_id', userId).order('created_at')
      ])

      results.tests.fullDashboard = {
        status: 'passed',
        message: 'Full dashboard query successful',
        data: {
          categories: categoriesData.data?.length || 0,
          itemClasses: itemClassesData.data?.length || 0,
          locations: locationsData.data?.length || 0,
          items: itemsData.data?.length || 0,
          borrowers: borrowersData.data?.length || 0,
          borrowTransactions: borrowTransactionsData.data?.length || 0,
          itemGiveaways: itemGiveawaysData.data?.length || 0
        }
      }
      results.summary.passed++
    } catch (error) {
      results.tests.fullDashboard = {
        status: 'failed',
        message: 'Full dashboard query failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }
      results.summary.failed++
    }

    return NextResponse.json({
      success: results.summary.failed === 0,
      message: `Dashboard test completed: ${results.summary.passed} passed, ${results.summary.failed} failed, ${results.summary.warnings} warnings`,
      results
    })

  } catch (error) {
    console.error('Dashboard test error:', error)
    return NextResponse.json({
      success: false,
      error: 'Dashboard test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

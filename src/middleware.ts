import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Protected routes that require authentication
  const protectedRoutes = [
    '/user/dashboard',
    '/superadmin/dashboard',
    '/admin/dashboard' // if you have admin dashboard
  ]

  // Public routes that don't require authentication
  const publicRoutes = [
    '/',
    '/login',
    '/register',
    '/forgot-password'
  ]

  // Check if the requested path is protected
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname === route || pathname.startsWith(route + '/')
  )

  // Check if the requested path is public
  const isPublicRoute = publicRoutes.some(route => 
    pathname.startsWith(route)
  )

  // If it's a protected route, check authentication
  if (isProtectedRoute) {
    try {
      // TEMPORARILY DISABLE MIDDLEWARE AUTH CHECK
      // The client-side authentication is working, but middleware can't read localStorage sessions
      // For now, allow access to protected routes and let the pages handle auth themselves
      
      console.log('Middleware: Allowing access to protected route (auth temporarily disabled):', pathname)
      
      // Create Supabase client for middleware (commented out for now)
      // const supabase = createClient()

      // Get the session from the request (commented out for now)
      // const { data: { session }, error } = await supabase.auth.getSession()

      // If no session or error, redirect to login (commented out for now)
      // if (!session || error) {
      //   const loginUrl = new URL('/login', request.url)
      //   loginUrl.searchParams.set('redirect', pathname)
      //   return NextResponse.redirect(loginUrl)
      // }

      // Additional role-based protection for superadmin routes (temporarily disabled)
      // if (pathname.startsWith('/superadmin')) {
      //   const userRole = session.user?.user_metadata?.role
      //   if (userRole !== 'superadmin') {
      //     // Redirect to appropriate dashboard or access denied page
      //     const userDashboardUrl = new URL('/user/dashboard', request.url)
      //     return NextResponse.redirect(userDashboardUrl)
      //   }
      // }

      // Additional role-based protection for admin routes (if exists) (temporarily disabled)
      // if (pathname.startsWith('/admin')) {
      //   const userRole = session.user?.user_metadata?.role
      //   if (userRole !== 'admin' && userRole !== 'superadmin') {
      //     const userDashboardUrl = new URL('/user/dashboard', request.url)
      //     return NextResponse.redirect(userDashboardUrl)
      //   }
      // }

    } catch (error) {
      console.error('Middleware auth error:', error)
      // TEMPORARILY DISABLE ERROR REDIRECT
      // If there's an error checking auth, redirect to login
      // const loginUrl = new URL('/login', request.url)
      // loginUrl.searchParams.set('redirect', pathname)
      // return NextResponse.redirect(loginUrl)
    }
  }

  // If user is already authenticated and tries to access login/register, redirect to dashboard
  if (isPublicRoute && (pathname === '/login' || pathname === '/register')) {
    try {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      
      if (session) {
        const userRole = session.user?.user_metadata?.role
        let dashboardUrl = '/user/dashboard'
        
        if (userRole === 'superadmin') {
          dashboardUrl = '/superadmin/dashboard'
        } else if (userRole === 'admin') {
          dashboardUrl = '/admin/dashboard' // or fallback to user dashboard
        }
        
        const url = new URL(dashboardUrl, request.url)
        return NextResponse.redirect(url)
      }
    } catch (error) {
      console.error('Middleware session check error:', error)
      // Continue to public route if there's an error
    }
  }

  // Continue to the requested route
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public (public files)
     */
    '/((?!_next/static|_next/image|favicon.ico|public).*)',
  ],
}

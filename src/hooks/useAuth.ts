'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { ensureUserProfile, handleUserAuthentication } from '@/lib/userProfile'

export interface User {
  id: string
  email: string
  name?: string
  role?: 'user' | 'admin' | 'superadmin'
}

export function useAuth(requiredRole?: 'user' | 'admin' | 'superadmin') {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Only show loading if we don't have user data yet
        if (!user) {
          setLoading(true)
        }
        setError(null)

        // Get current session and handle user profile
        try {
          const authResult = await handleUserAuthentication()
          
          // Set user state with profile data
          setUser({
            id: authResult.profile.id,
            email: authResult.profile.email,
            name: authResult.profile.name,
            role: authResult.profile.role as 'user' | 'admin' | 'superadmin'
          })

          console.log(`✅ User authenticated and profile ${authResult.operation}`)

          // Check role requirements
          if (requiredRole) {
            const userRole = authResult.profile.role || 'user'
            
            if (requiredRole === 'superadmin' && userRole !== 'superadmin') {
              setError('Insufficient permissions')
              router.push('/user/dashboard')
              return
            }
            
            if (requiredRole === 'admin' && userRole !== 'admin' && userRole !== 'superadmin') {
              setError('Insufficient permissions')
              router.push('/user/dashboard')
              return
            }
          }

        } catch (authError) {
          console.error('❌ Authentication error:', authError)
          setError('Authentication failed')
          router.push('/login')
          return
        }

      } catch (err) {
        console.error('Auth check error:', err)
        setError('Authentication check failed')
        router.push('/login')
      } finally {
        setLoading(false)
      }
    }

    checkAuth()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT') {
          setUser(null)
          setLoading(false)
          router.push('/login')
        } else if (event === 'SIGNED_IN' && session && !user) {
          // User signed in - ensure profile is created/updated
          try {
            await ensureUserProfile(
              session.user.id,
              session.user.email || '',
              session.user.user_metadata || {}
            )
            console.log('✅ User profile ensured on sign in')
          } catch (profileError) {
            console.error('❌ Error ensuring profile on sign in:', profileError)
          }
          // Only re-check auth when signed in and we don't have user data yet
          checkAuth()
        } else if (event === 'TOKEN_REFRESHED' && session) {
          // Handle token refresh without full re-check
          // Just update the session silently
          console.log('Token refreshed')
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [router, requiredRole, user])

  const signOut = async () => {
    try {
      await supabase.auth.signOut()
      router.push('/login')
    } catch (error) {
      console.error('Sign out error:', error)
      setError('Failed to sign out')
    }
  }

  return {
    user,
    loading,
    error,
    signOut,
    isAuthenticated: !!user
  }
}

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { ensureUserProfile } from '@/lib/userProfile'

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

        // Get current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession()

        if (sessionError || !session) {
          setError('Not authenticated')
          router.push('/login')
          return
        }

        // Get user profile from database first
        const { data: profileData, error: profileError } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single()

        if (profileError && profileError.code !== 'PGRST116') {
          console.error('Profile fetch error:', profileError)
        }

        // Only ensure profile if it doesn't exist
        if (!profileData) {
          try {
            await ensureUserProfile(
              session.user.id,
              session.user.email || '',
              session.user.user_metadata || {}
            )
            console.log('✅ User profile created')
          } catch (profileError) {
            console.error('❌ Error creating profile:', profileError)
          }
        }

        // Set user state with existing profile data or session data
        setUser({
          id: session.user.id,
          email: session.user.email || '',
          name: profileData?.name || session.user.user_metadata?.name || session.user.email?.split('@')[0],
          role: profileData?.role as 'user' | 'admin' | 'superadmin' || session.user.user_metadata?.role || 'user'
        })

        // Check role requirements
        if (requiredRole) {
          const userRole = profileData?.role || session.user.user_metadata?.role || 'user'
          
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
          // User signed in - just check auth, don't create profile here
          // Profile creation is handled in checkAuth function
          console.log('✅ User signed in, checking auth')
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

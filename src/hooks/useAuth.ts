'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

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

        // Get user profile from database
        const { data: profileData, error: profileError } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single()

        if (profileError) {
          console.error('Profile fetch error:', profileError)
          // Use session data as fallback
          setUser({
            id: session.user.id!,
            email: session.user.email!,
            name: session.user.user_metadata?.name || session.user.email?.split('@')[0],
            role: session.user.user_metadata?.role || 'user'
          })
        } else {
          setUser({
            id: profileData.id,
            email: profileData.email,
            name: profileData.name,
            role: profileData.role as 'user' | 'admin' | 'superadmin'
          })
        }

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

'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Eye, EyeOff, LogIn, AlertCircle, CheckCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Handle URL parameters for confirmation messages
  useEffect(() => {
    const message = searchParams.get('message')
    const errorParam = searchParams.get('error')
    
    // Use setTimeout to avoid synchronous setState
    setTimeout(() => {
      if (message === 'email_confirmed') {
        const profileCreated = searchParams.get('profile_created') === 'true'
        if (profileCreated) {
          setSuccessMessage('Email confirmed successfully! Your account has been created and you can now log in.')
        } else {
          setSuccessMessage('Email confirmed successfully! You can now log in.')
        }
      }
      
      if (errorParam) {
        switch (errorParam) {
          case 'invalid_token':
            setError('Invalid or expired confirmation link. Please try registering again.')
            break
          case 'profile_creation_failed':
            setError('Email confirmed but there was an issue creating your profile. Please contact support.')
            break
          case 'server_error':
            setError('Server error during confirmation. Please try again or contact support.')
            break
          default:
            setError('An error occurred during email confirmation.')
        }
      }
    }, 0)
  }, [searchParams])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setSuccessMessage('')

    try {
      // Validate form
      if (!formData.email || !formData.password) {
        setError('Please fill in all fields')
        setIsLoading(false)
        return
      }

      // Authenticate with Supabase
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password
      })

      if (error) {
        setError(error.message || 'Invalid email or password')
        return
      }

      if (!data.user) {
        setError('Login failed')
        return
      }

      // Get user profile to determine role and redirect
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('role, department_id, name')
        .eq('id', data.user.id)
        .single()

      if (profileError) {
        console.error('Profile fetch error:', profileError)
        // Default to user dashboard if profile fetch fails
        router.push('/user/dashboard')
        return
      }

      // Check if profile exists and has data
      if (!profile) {
        console.log('No profile found for user, attempting to create one...')
        
        // Try to create user profile automatically
        try {
          const response = await fetch('/api/create-user-profile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: data.user.id })
          })
          
          const result = await response.json()
          
          if (result.success) {
            console.log('User profile created successfully:', result.user)
            // Fetch the newly created profile
            const { data: newProfile } = await supabase
              .from('users')
              .select('role, department_id, name')
              .eq('id', data.user.id)
              .single()
            
            if (newProfile) {
              const userRole = newProfile.role || 'user'
              switch (userRole) {
                case 'superadmin':
                  router.push('/superadmin/dashboard')
                  break
                case 'admin':
                  router.push('/admin/dashboard')
                  break
                default:
                  router.push('/user/dashboard')
                  break
              }
              return
            }
          } else {
            console.error('Failed to create user profile:', result.error)
          }
        } catch (error) {
          console.error('Error creating user profile:', error)
        }
        
        // Default to user dashboard if profile creation fails
        router.push('/user/dashboard')
        return
      }

      // Redirect based on user role
      const userRole = profile.role || 'user'
      
      switch (userRole) {
        case 'superadmin':
          router.push('/superadmin/dashboard')
          break
        case 'admin':
          router.push('/admin/dashboard') // or fallback to user dashboard if admin dashboard doesn't exist
          break
        default:
          router.push('/user/dashboard')
          break
      }

    } catch (error) {
      console.error('Login error:', error)
      setError('An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    // Clear messages when user starts typing
    if (error || successMessage) {
      setError('')
      setSuccessMessage('')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-400 via-blue-500 to-orange-400 animate-gradient-shift flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full">
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6">
            <img 
              src="/image/bulan-logo.png" 
              alt="Bulan Inventory Logo" 
              className="h-20 w-auto drop-shadow-lg"
            />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Bulan Inventory
          </h1>
          <p className="text-black-600">
            Sign in to manage your inventory system
          </p>
        </div>
        
        {/* Login Card */}
        <Card className="shadow-xl border border-gray-200 bg-white">
          <CardHeader className="space-y-1 pb-6">
            <CardTitle className="text-2xl font-semibold text-center text-gray-900">Welcome Back</CardTitle>
            <CardDescription className="text-center text-gray-700">
              Enter your credentials to access your account
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <form onSubmit={handleSubmit} className="space-y-5">
              {successMessage && (
                <Alert className="border-green-200 bg-green-50 text-green-800">
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>{successMessage}</AlertDescription>
                </Alert>
              )}
              
              {error && (
                <Alert className="border-red-200 bg-red-50 text-red-800">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium text-gray-900">
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@company.com"
                    className="h-11 border border-gray-300 bg-white text-gray-900 focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium text-gray-900">
                    Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Enter your password"
                      className="h-11 border border-gray-300 bg-white text-gray-900 focus:border-blue-500 focus:ring-blue-500 pr-10"
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center space-x-2">
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="remember-me" className="text-sm text-gray-900 cursor-pointer">
                    Remember me
                  </label>
                </div>
                
                <div className="text-sm">
                  <Link href="/forgot-password" className="font-medium text-blue-600 hover:text-blue-500 transition-colors">
                    Forgot password?
                  </Link>
                </div>
              </div>
              
              <Button
                type="submit"
                className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-lg transition-all duration-200 hover:shadow-xl"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Signing in...
                  </div>
                ) : (
                  <>
                    <LogIn className="h-4 w-4 mr-2" />
                    Sign in
                  </>
                )}
              </Button>
            </form>
            
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-900">
                Don&apos;t have an account?{' '}
                <Link href="/register" className="font-medium text-blue-600 hover:text-blue-500 transition-colors">
                  Create one now
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
        
        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-xs text-black-500">
            Developed by John Lloyd Gracilla © 2026 Bulan Inventory System. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-600 to-indigo-600 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  )
}

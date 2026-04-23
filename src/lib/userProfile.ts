import { supabase } from './supabase'

export interface UserProfileData {
  id: string
  email: string
  name?: string
  contact_number?: string
  department_id?: string | null
  role?: 'user' | 'admin' | 'superadmin'
  status?: string
}

export interface EnsureUserProfileResponse {
  success: boolean
  operation: 'created' | 'updated'
  message: string
  user: UserProfileData
}

/**
 * Ensures user profile exists in public.users table
 * Creates new profile if doesn't exist, updates if it does
 */
export async function ensureUserProfile(
  userId: string, 
  email: string, 
  userMetadata?: any
): Promise<EnsureUserProfileResponse> {
  try {
    const response = await fetch('/api/ensure-user-profile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId,
        email,
        userMetadata: userMetadata || {}
      })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
      throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
    }

    const result = await response.json()
    console.log(`✅ User profile ${result.operation}:`, result.user)
    return result

  } catch (error) {
    console.error('❌ Error ensuring user profile:', error)
    throw error
  }
}

/**
 * Checks if user profile exists in public.users table
 */
export async function checkUserProfileExists(userId: string): Promise<{ exists: boolean; user: UserProfileData | null }> {
  try {
    const response = await fetch(`/api/ensure-user-profile?userId=${encodeURIComponent(userId)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
      throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
    }

    const result = await response.json()
    return result

  } catch (error) {
    console.error('❌ Error checking user profile:', error)
    throw error
  }
}

/**
 * Enhanced function to handle user authentication and profile management
 * Automatically ensures user profile is created/updated on authentication
 */
export async function handleUserAuthentication(): Promise<{
  user: any
  profile: UserProfileData
  operation: 'created' | 'updated' | 'existing'
}> {
  try {
    // Get current session
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()

    if (sessionError || !session) {
      throw new Error('User not authenticated')
    }

    // Ensure user profile exists
    const profileResult = await ensureUserProfile(
      session.user.id,
      session.user.email || '',
      session.user.user_metadata || {}
    )

    return {
      user: session.user,
      profile: profileResult.user,
      operation: profileResult.operation
    }

  } catch (error) {
    console.error('❌ Error handling user authentication:', error)
    throw error
  }
}

/**
 * Updates user profile with new metadata
 */
export async function updateUserProfile(
  userId: string, 
  updates: Partial<UserProfileData>
): Promise<UserProfileData> {
  try {
    const response = await fetch('/api/ensure-user-profile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId,
        email: updates.email,
        userMetadata: updates
      })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
      throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
    }

    const result = await response.json()
    console.log(`✅ User profile updated:`, result.user)
    return result.user

  } catch (error) {
    console.error('❌ Error updating user profile:', error)
    throw error
  }
}

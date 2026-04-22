import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'
import crypto from 'crypto'

// Verify webhook signature from Supabase
function verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
  const hmac = crypto.createHmac('sha256', secret)
  hmac.update(payload)
  const expectedSignature = hmac.digest('base64')
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const signature = request.headers.get('supabase-signature')
    
    console.log('Webhook received - Body length:', body.length)
    console.log('Webhook signature present:', !!signature)
    
    // Verify webhook signature (optional but recommended)
    const webhookSecret = process.env.SUPABASE_WEBHOOK_SECRET
    if (webhookSecret && signature) {
      if (!verifyWebhookSignature(body, signature, webhookSecret)) {
        console.error('Invalid webhook signature')
        return NextResponse.json(
          { error: 'Invalid signature' },
          { status: 401 }
        )
      }
    }

    const event = JSON.parse(body)
    console.log('Received Supabase auth webhook:', JSON.stringify(event, null, 2))

    // Handle user confirmation event
    if (event.type === 'user.confirmed' || event.type === 'user.updated') {
      const user = event.data.user
      console.log('Processing user confirmation for:', user.email, 'ID:', user.id)
      
      const adminClient = createAdminClient()

      // Check if user profile already exists
      const { data: existingUser, error: checkError } = await adminClient
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single()

      console.log('Existing user check result:', { existingUser, checkError })

      if (checkError && checkError.code !== 'PGRST116') { // PGRST116 is "not found"
        console.error('Error checking existing user:', checkError)
        return NextResponse.json(
          { error: 'Error checking user profile', details: checkError },
          { status: 500 }
        )
      }

      // If user profile already exists, just return success
      if (existingUser) {
        console.log('User profile already exists for confirmed user:', user.id)
        return NextResponse.json(
          { message: 'User profile already exists', user: existingUser },
          { status: 200 }
        )
      }

      // Extract profile data from user metadata
      const userMetadata = user.user_metadata || {}
      console.log('User metadata:', JSON.stringify(userMetadata, null, 2))
      
      const profileData = userMetadata.profile_data || {
        name: userMetadata.name || user.email?.split('@')[0] || 'Unknown',
        email: user.email || '',
        contact_number: userMetadata.contact_number || '',
        department_id: userMetadata.department_id || null,
        role: userMetadata.role || 'user',
        status: 'active'
      }

      console.log('Profile data to be inserted:', JSON.stringify(profileData, null, 2))

      // Create user profile since email is confirmed
      const { data: newUserData, error: createUserError } = await adminClient
        .from('users')
        .insert([{
          id: user.id,
          name: profileData.name,
          email: profileData.email,
          contact_number: profileData.contact_number,
          department_id: profileData.department_id,
          role: profileData.role,
          status: profileData.status
        }])
        .select()
        .single()

      console.log('Profile creation result:', { data: newUserData, error: createUserError })

      if (createUserError) {
        console.error('Error creating user profile from webhook:', createUserError)
        return NextResponse.json(
          { error: 'Failed to create user profile', details: createUserError },
          { status: 500 }
        )
      }

      console.log('User profile created automatically from webhook:', newUserData)
      return NextResponse.json(
        { 
          message: 'User profile created successfully from webhook',
          user: newUserData
        },
        { status: 201 }
      )
    }

    // Handle other auth events if needed
    console.log('Ignoring webhook event type:', event.type)
    return NextResponse.json(
      { message: 'Webhook received but no action taken' },
      { status: 200 }
    )

  } catch (error) {
    console.error('Unexpected error in Supabase webhook:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

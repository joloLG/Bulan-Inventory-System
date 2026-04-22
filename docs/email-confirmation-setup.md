# Email Confirmation Setup Guide

## Overview

The Bulan Inventory System now automatically creates user profiles in the `users` table only after email confirmation. This ensures that only verified users appear in the users table.

## How It Works

### Registration Flow
1. User fills out registration form
2. System creates Supabase auth user with profile data stored in `user_metadata`
3. User receives email confirmation link
4. **No profile is created in the `users` table yet**

### Email Confirmation Flow
1. User clicks confirmation link in email
2. Supabase automatically confirms the email
3. **Two methods create the user profile:**
   - **Method 1:** Supabase webhook triggers automatic profile creation
   - **Method 2:** Manual confirmation API endpoint (backup)

### Login Flow
1. User logs in with confirmed email
2. System checks for profile in `users` table
3. If profile exists, user is redirected to appropriate dashboard

## Configuration Required

### 1. Supabase Email Settings
In your Supabase project settings:
- Enable email confirmation
- Configure SMTP settings or use Supabase email service
- Set confirmation URL template to: `https://yourdomain.com/api/auth/confirm?token={{ .Token }}&refresh_token={{ .RefreshToken }}`

### 2. Environment Variables
Add these to your `.env.local` file:
```env
# Optional: For webhook signature verification
SUPABASE_WEBHOOK_SECRET=your_webhook_secret_here
```

### 3. Supabase Webhook (Optional but Recommended)
Set up a webhook in Supabase:
1. Go to Settings > Webhooks
2. Create new webhook
3. Select "Authentication" events
4. Set URL: `https://yourdomain.com/api/webhooks/supabase/auth`
5. Add secret if using signature verification
6. Select events: `user.confirmed`, `user.updated`

## API Endpoints

### Registration: `POST /api/auth/register`
Creates auth user only, stores profile data in metadata.

### Email Confirmation: `GET /api/auth/confirm`
Handles email confirmation links and creates user profiles.
- URL: `/api/auth/confirm?token=TOKEN&refresh_token=REFRESH_TOKEN`
- Redirects to login with success/error messages

### Webhook Handler: `POST /api/webhooks/supabase/auth`
Handles Supabase auth webhooks for automatic profile creation.

## Database Changes

No database schema changes required. The system uses existing `users` table and Supabase auth.

## Testing the Flow

1. **Test Registration:**
   - Register a new user
   - Check `users` table - should NOT have a record
   - Check Supabase auth.users - should have unconfirmed user

2. **Test Email Confirmation:**
   - Click confirmation link in email
   - Check `users` table - should now have the user record
   - Try logging in - should work

3. **Test Login Messages:**
   - Visit `/login?message=email_confirmed&profile_created=true`
   - Should see success message

## Troubleshooting

### User not appearing in table after confirmation
- Check webhook logs in Supabase
- Verify webhook URL is accessible
- Check API logs for errors

### Confirmation link not working
- Verify URL template in Supabase settings
- Check API endpoint is deployed
- Check for CORS issues

### Email not being sent
- Verify Supabase email settings
- Check email templates
- Verify recipient email is correct

## Security Notes

- User profiles are only created after email verification
- Webhook signature verification is optional but recommended
- All profile creation uses admin client to bypass RLS
- Users cannot access system until email is confirmed

## Benefits

1. **Clean Users Table:** Only verified users appear
2. **Better Security:** Email verification required
3. **Automatic Process:** No manual intervention needed
4. **Fallback Options:** Multiple confirmation methods
5. **Good UX:** Clear success/error messages

## Files Modified/Created

- `src/app/api/auth/register/route.ts` - Modified to not create profile immediately
- `src/app/api/auth/confirm/route.ts` - New confirmation endpoint
- `src/app/api/webhooks/supabase/auth/route.ts` - New webhook handler
- `src/app/login/page.tsx` - Enhanced with confirmation messages
- `docs/email-confirmation-setup.md` - This documentation file

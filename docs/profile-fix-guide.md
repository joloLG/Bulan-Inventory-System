# User Profile Fix Guide

## Problem
After confirming their email, users can't log in because their profile wasn't automatically created in the `users` table.

## Solutions

### 1. Automatic Fix (Recommended)
The login page now automatically attempts to create user profiles for users who don't have one. Simply try logging in again.

### 2. Manual Fix Page
If automatic fix doesn't work, visit: `/fix-profile`

This page will:
- Check if you're logged in
- Create your profile automatically from your registration data
- Redirect you to the dashboard

### 3. API Endpoint (For Developers)
Use the `/api/create-user-profile` endpoint:

```bash
curl -X POST http://localhost:3000/api/create-user-profile \
  -H "Content-Type: application/json" \
  -d '{"userId": "your-user-id"}'
```

## How It Works

1. **Registration**: User data is stored in Supabase Auth metadata
2. **Email Confirmation**: Webhook should create profile in `users` table
3. **Login**: System checks for profile, creates if missing

## Troubleshooting

### Check Webhook Status
```bash
curl http://localhost:3000/api/test-webhook
```

### Check Database Connection
```bash
curl http://localhost:3000/api/test-db
```

### Check Supabase Config
```bash
curl http://localhost:3000/api/test-supabase
```

## Environment Variables Required
- `SUPABASE_SERVICE_ROLE_KEY` (for admin operations)
- `SUPABASE_WEBHOOK_SECRET` (for webhook verification)

## Common Issues

1. **Webhook not configured**: Supabase webhook URL needs to point to `/api/webhooks/supabase/auth`
2. **Missing service role key**: Admin operations require service role key
3. **RLS policies**: Ensure users table has proper RLS policies

## Manual Database Fix
If all else fails, manually insert the user:

```sql
INSERT INTO public.users (id, name, email, contact_number, department_id, role, status)
VALUES (
  'user-id-from-auth',
  'User Name',
  'email@example.com',
  'contact-number',
  'department-id',
  'user',
  'active'
);
```

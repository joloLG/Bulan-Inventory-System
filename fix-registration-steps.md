# 🔧 Fix Registration Issues - Step by Step

## 🚨 Current Problem
- Registration API returns 400 Bad Request
- SQL functions causing conflicts
- Need to isolate the exact issue

## 🔍 Debugging Steps

### Step 1: Check Current Database State
Run this SQL in Supabase SQL Editor:
```sql
-- See what exists currently
SELECT proname FROM pg_proc WHERE proname LIKE '%user%';
SELECT tgname FROM pg_trigger WHERE tgname LIKE '%user%';
```

### Step 2: Clean Up Existing Functions
Run the debug SQL file:
```sql
-- This will clean up all problematic functions/triggers
-- Then create a simple, working trigger
```

### Step 3: Test Registration
1. **Check Browser Network Tab:**
   - Open DevTools → Network
   - Try to register
   - Look at the failed request
   - Check the response body for exact error

2. **Check Server Logs:**
   - Look at terminal where `npm run dev` is running
   - Check for any error messages

3. **Test with Simple Endpoint:**
   - Use the test endpoint at `/api/test-endpoint`
   - This bypasses the normal registration flow

## 🛠️ Solutions

### Solution A: Clean Database (Recommended)
1. Run `debug-registration.sql` in Supabase
2. Try registration again
3. If it works, the issue was conflicting functions

### Solution B: Manual Profile Creation
If triggers keep causing issues, disable them temporarily:
```sql
-- Disable all user triggers
DROP TRIGGER IF EXISTS simple_user_trigger ON auth.users;
```

### Solution C: Check RLS Policies
The issue might be Row Level Security policies:
```sql
-- Check if RLS is blocking profile creation
SELECT * FROM pg_policies WHERE tablename = 'users';
```

## 🔧 Quick Fix

Run this SQL first (cleans up everything):
```sql
-- Clean slate
DROP FUNCTION IF EXISTS public.ensure_user_profile() CASCADE;
DROP FUNCTION IF EXISTS public.auto_create_user_profile() CASCADE;
DROP FUNCTION IF EXISTS public.create_user_profile_trigger() CASCADE;
DROP FUNCTION IF EXISTS public.simple_user_trigger() CASCADE;
DROP TRIGGER IF EXISTS ensure_user_profile ON auth.users;
DROP TRIGGER IF EXISTS auto_create_user_profile ON auth.users;
DROP TRIGGER IF EXISTS create_user_profile_trigger ON auth.users;
DROP TRIGGER IF EXISTS simple_user_trigger ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
```

Then try registration. If it works, we know the issue was the SQL functions.

## 📋 What to Check

1. **Browser Console**: Any JavaScript errors?
2. **Network Tab**: What's the exact 400 error message?
3. **Server Logs**: Any database connection errors?
4. **Supabase Logs**: Any function execution errors?

## 🎯 Most Likely Issues

1. **Function Name Conflicts**: Multiple functions with similar names
2. **RLS Policies**: Blocking profile creation
3. **Trigger Execution**: Trigger failing and blocking auth
4. **Database Permissions**: Service role issues

## ✅ Working Solution

Once we identify the exact issue, the final solution should be:
- Simple trigger that works reliably
- No conflicts with existing functions
- Proper error handling
- Doesn't interfere with registration flow

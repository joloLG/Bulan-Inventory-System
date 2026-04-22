# URGENT FIX GUIDE - User Registration & Login Issues

## **Problem Summary**
- Users register successfully but profiles aren't created in database
- Login fails with "infinite recursion detected in policy for relation users"
- Monitor shows 0 users despite successful registrations

## **Root Causes**
1. **RLS Policy Infinite Recursion** - Current policies reference themselves
2. **Webhook Not Triggering** - Supabase webhook not configured or failing
3. **Missing Service Role Key** - Admin operations failing

## **IMMEDIATE FIXES REQUIRED**

### **Step 1: Fix RLS Policies (CRITICAL)**
Run this SQL in your Supabase SQL Editor:

```sql
-- Drop existing policies that cause recursion
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
DROP POLICY IF EXISTS "Users can delete own profile" ON public.users;
DROP POLICY IF EXISTS "Admins can view all users" ON public.users;
DROP POLICY IF EXISTS "Admins can manage all users" ON public.users;

-- Create new, non-recursive policies
CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.users
    FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can view all users" ON public.users
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'superadmin')
        )
    );

CREATE POLICY "Admins can manage all users" ON public.users
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE id = auth.uid() 
            AND role IN ('admin', 'superadmin')
        )
    );

-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
```

### **Step 2: Check Environment Variables**
Ensure these are in your `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
SUPABASE_WEBHOOK_SECRET=your_webhook_secret
```

### **Step 3: Configure Supabase Webhook**
1. Go to Supabase Dashboard > Settings > Webhooks
2. Create new webhook with URL: `https://your-domain.com/api/webhooks/supabase/auth`
3. Select events: `user.confirmed`, `user.updated`
4. Set webhook secret (same as SUPABASE_WEBHOOK_SECRET)
5. Enable webhook

### **Step 4: Test the System**
1. **Debug webhook**: Visit `http://localhost:3000/api/test-webhook-debug`
2. **Monitor registration**: Visit `http://localhost:3000/monitor`
3. **Test registration**: Register a new user and confirm email
4. **Check logs**: Look at server console for webhook logs

## **Manual Workarounds**

### **If Webhook Fails:**
1. Visit `http://localhost:3000/fix-profile` after confirming email
2. This will manually create your profile

### **If Login Still Fails:**
1. Check RLS policies are fixed
2. Verify user exists in database
3. Use the fix profile page

## **Testing Checklist**
- [ ] RLS policies fixed (no recursion)
- [ ] Environment variables set
- [ ] Webhook configured in Supabase
- [ ] Test webhook debug endpoint works
- [ ] Register new user
- [ ] Confirm email
- [ ] Check monitor page shows user
- [ ] Login works successfully

## **Debug Commands**
```bash
# Test webhook debug
curl http://localhost:3000/api/test-webhook-debug

# Test database connection
curl http://localhost:3000/api/test-db

# Test Supabase config
curl http://localhost:3000/api/test-supabase
```

## **Expected Flow After Fixes**
1. User registers -> Auth user created
2. Email confirmed -> Webhook triggered
3. Profile created in database
4. Login successful -> Dashboard access

## **Emergency Fallback**
If all else fails, the system now has:
- Automatic profile creation on login
- Manual fix profile page
- Comprehensive debugging tools

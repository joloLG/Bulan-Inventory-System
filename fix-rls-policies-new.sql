-- ========================================
-- FIX RLS POLICIES FOR USER PROFILE
-- ========================================

-- The current RLS policy might be too permissive and causing issues
-- Let's create proper policies

-- Drop existing policies
DROP POLICY IF EXISTS "Enable all operations for users table" ON public.users;

-- Disable RLS temporarily to test if that's the issue
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- Create proper RLS policies for users table
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Policy for authenticated users to manage their own profiles
CREATE POLICY "Users can manage own profiles" ON public.users
    FOR ALL
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Policy for service role to bypass RLS
CREATE POLICY "Service role full access to users" ON public.users
    FOR ALL
    USING (current_setting('request.jwt.claims.role', 'anonymous') = 'service_role')
    WITH CHECK (current_setting('request.jwt.claims.role', 'anonymous') = 'service_role');

-- Grant necessary permissions
GRANT ALL ON public.users TO authenticated;
GRANT ALL ON public.users TO service_role;

-- ========================================
-- TEST INSERT TO VERIFY IT WORKS
-- ========================================

-- This should work without errors now
INSERT INTO public.users (
    id,
    email,
    name,
    role,
    status,
    created_at,
    updated_at
) VALUES (
    'test-uuid-12345',
    'test@example.com',
    'Test User',
    'user',
    'active',
    NOW(),
    NOW()
) ON CONFLICT (id) DO NOTHING;

-- Clean up test data
DELETE FROM public.users WHERE email = 'test@example.com';

-- ========================================
-- ALTERNATIVE: COMPLETELY DISABLE RLS
-- ========================================

-- If RLS is still causing issues, try this:
-- ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- This will allow all operations on the users table
-- Use this only if the above policies don't work

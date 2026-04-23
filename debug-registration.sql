-- ========================================
-- DEBUG REGISTRATION ISSUES
-- ========================================

-- First, let's check what functions/triggers currently exist
SELECT 
    proname as function_name,
    pronargs as arguments
FROM pg_proc 
WHERE proname LIKE '%user%' OR proname LIKE '%profile%';

-- Check existing triggers
SELECT 
    tgname as trigger_name,
    tgrelid::regclass as table_name,
    tgfoid::regproc as function_name
FROM pg_trigger 
WHERE tgname LIKE '%user%' OR tgname LIKE '%profile%';

-- Check if users table exists and its structure
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'users' AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check RLS policies on users table
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'users';

-- Test a simple insert to see what fails
-- This is just for debugging - remove after testing
/*
INSERT INTO public.users (
    id,
    name,
    email,
    role,
    status,
    created_at,
    updated_at
) VALUES (
    'test-uuid-12345',
    'Test User',
    'test@example.com',
    'user',
    'active',
    NOW(),
    NOW()
);
*/

-- Clean up any existing problematic functions/triggers
DROP FUNCTION IF EXISTS public.ensure_user_profile() CASCADE;
DROP FUNCTION IF EXISTS public.auto_create_user_profile() CASCADE;
DROP FUNCTION IF EXISTS public.create_user_profile_trigger() CASCADE;
DROP TRIGGER IF EXISTS ensure_user_profile ON auth.users;
DROP TRIGGER IF EXISTS auto_create_user_profile ON auth.users;
DROP TRIGGER IF EXISTS create_user_profile_trigger ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create the simplest possible trigger
CREATE OR REPLACE FUNCTION public.simple_user_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Simple insert without any complex logic
    INSERT INTO public.users (id, email, name, role, status, created_at, updated_at)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'name', SPLIT_PART(NEW.email, '@', 1)),
        'user',
        'active',
        NOW(),
        NOW()
    );
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        RETURN NEW;
END;
$$;

-- Create the trigger
CREATE TRIGGER simple_user_trigger
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.simple_user_trigger();

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.simple_user_trigger TO service_role;

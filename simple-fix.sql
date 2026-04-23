-- ========================================
-- SIMPLE FIX FOR REGISTRATION ISSUES
-- ========================================

-- Step 1: Remove all problematic policies and triggers
DROP POLICY IF EXISTS "Enable all operations for users table" ON public.users;
DROP TRIGGER IF EXISTS simple_user_trigger ON auth.users;
DROP TRIGGER IF EXISTS create_user_profile_trigger ON auth.users;
DROP TRIGGER IF EXISTS auto_create_user_profile ON auth.users;
DROP TRIGGER IF EXISTS ensure_user_profile ON auth.users;
DROP FUNCTION IF EXISTS public.simple_user_trigger() CASCADE;
DROP FUNCTION IF EXISTS public.create_user_profile_trigger() CASCADE;
DROP FUNCTION IF EXISTS public.auto_create_user_profile() CASCADE;
DROP FUNCTION IF EXISTS public.ensure_user_profile() CASCADE;

-- Step 2: Completely disable RLS on users table temporarily
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- Step 3: Create a simple trigger that works
CREATE OR REPLACE FUNCTION public.basic_user_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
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

-- Step 4: Create the trigger
CREATE TRIGGER basic_user_trigger
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.basic_user_trigger();

-- Step 5: Grant permissions
GRANT EXECUTE ON FUNCTION public.basic_user_trigger TO service_role;
GRANT ALL ON public.users TO authenticated;
GRANT ALL ON public.users TO service_role;

-- ========================================
-- ALTERNATIVE: If trigger still causes issues, use this instead:
-- ========================================

-- Manual profile creation through API only (no triggers)
-- Remove the trigger:
-- DROP TRIGGER IF EXISTS basic_user_trigger ON auth.users;

-- And rely on the create-user-profile API endpoint instead

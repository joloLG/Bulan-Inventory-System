-- ========================================
-- MINIMAL USER PROFILE TRIGGER
-- ========================================
-- Simple trigger that creates user profiles automatically
-- No complex functions that could interfere with registration

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS create_user_profile_trigger ON auth.users;

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS public.create_user_profile_trigger();

-- Create simple trigger function
CREATE OR REPLACE FUNCTION public.create_user_profile_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Insert user profile for new auth users
    INSERT INTO public.users (
        id,
        name,
        email,
        contact_number,
        department_id,
        role,
        status,
        created_at,
        updated_at
    ) VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'name', SPLIT_PART(NEW.email, '@', 1)),
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'contact_number', ''),
        COALESCE(NEW.raw_user_meta_data->>'department_id', NULL)::UUID,
        COALESCE(NEW.raw_user_meta_data->>'role', 'user'),
        'active',
        NOW(),
        NOW()
    );
    
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- Log error but don't fail the trigger
        RAISE LOG 'Error creating user profile: %', SQLERRM;
        RETURN NEW;
END;
$$;

-- Create the trigger
CREATE TRIGGER create_user_profile_trigger
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.create_user_profile_trigger();

-- ========================================
-- GRANTS
-- ========================================

-- Grant permission to execute the trigger function
GRANT EXECUTE ON FUNCTION public.create_user_profile_trigger TO service_role;

-- ========================================
-- USAGE NOTES
-- ========================================

/*
This trigger will automatically:
1. Create a profile in public.users when a new user is added to auth.users
2. Extract profile data from raw_user_meta_data
3. Use sensible defaults for missing data
4. Not interfere with the registration process

The trigger runs AFTER INSERT, so it won't block user creation.
If there's an error, it logs it but allows the operation to continue.
*/

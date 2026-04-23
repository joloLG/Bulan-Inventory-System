-- ========================================
-- SIMPLE AUTOMATIC USER PROFILE FUNCTION
-- ========================================
-- This function creates or updates user profiles without dependencies

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS public.auto_create_user_profile();

-- Create simple function
CREATE OR REPLACE FUNCTION public.auto_create_user_profile(
    p_user_id UUID,
    p_user_email TEXT,
    p_user_name TEXT DEFAULT NULL,
    p_user_contact_number TEXT DEFAULT NULL,
    p_user_department_id UUID DEFAULT NULL,
    p_user_role TEXT DEFAULT 'user'
)
RETURNS TABLE (
    operation TEXT,
    user_id UUID,
    user_email TEXT,
    user_name TEXT,
    user_role TEXT,
    message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    existing_user RECORD;
    result_operation TEXT;
    result_message TEXT;
BEGIN
    -- Check if user profile already exists
    SELECT * INTO existing_user 
    FROM public.users 
    WHERE id = p_user_id;
    
    IF existing_user IS NOT NULL THEN
        -- Update existing user profile
        UPDATE public.users 
        SET 
            name = COALESCE(p_user_name, existing_user.name, SPLIT_PART(p_user_email, '@', 1)),
            email = p_user_email,
            contact_number = COALESCE(p_user_contact_number, existing_user.contact_number),
            department_id = COALESCE(p_user_department_id, existing_user.department_id),
            role = COALESCE(p_user_role, existing_user.role, 'user'),
            updated_at = NOW()
        WHERE id = p_user_id;
        
        result_operation := 'updated';
        result_message := 'User profile updated successfully';
        
    ELSE
        -- Create new user profile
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
            p_user_id,
            COALESCE(p_user_name, SPLIT_PART(p_user_email, '@', 1), 'Unknown'),
            p_user_email,
            COALESCE(p_user_contact_number, ''),
            p_user_department_id,
            COALESCE(p_user_role, 'user'),
            'active',
            NOW(),
            NOW()
        );
        
        result_operation := 'created';
        result_message := 'User profile created successfully';
    END IF;
    
    -- Return the result
    RETURN QUERY SELECT 
        result_operation,
        p_user_id,
        p_user_email,
        COALESCE(p_user_name, SPLIT_PART(p_user_email, '@', 1), 'Unknown') as user_name,
        COALESCE(p_user_role, 'user') as user_role,
        result_message;
        
EXCEPTION
    WHEN OTHERS THEN
        -- Return error information
        RETURN QUERY SELECT 
            'error' as operation,
            p_user_id,
            p_user_email,
            COALESCE(p_user_name, SPLIT_PART(p_user_email, '@', 1), 'Unknown') as user_name,
            'user' as user_role,
            'Error: ' || SQLERRM as message;
END;
$$;

-- ========================================
-- SIMPLE TRIGGER FOR AUTOMATIC PROFILE CREATION
-- ========================================

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS auto_create_user_profile ON auth.users;

-- Create trigger function
CREATE OR REPLACE FUNCTION public.handle_new_user_creation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Automatically create user profile for new auth user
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
        COALESCE(NEW.raw_user_meta_data->>'name', SPLIT_PART(NEW.email, '@', 1), 'Unknown'),
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'contact_number', ''),
        NEW.raw_user_meta_data->>'department_id'::UUID,
        COALESCE(NEW.raw_user_meta_data->>'role', 'user'),
        'active',
        NOW(),
        NOW()
    );
    
    RETURN NEW;
END;
$$;

-- Create the trigger
CREATE TRIGGER auto_create_user_profile
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user_creation();

-- ========================================
-- GRANTS
-- ========================================

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION public.auto_create_user_profile TO authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user_creation TO service_role;

-- ========================================
-- USAGE EXAMPLES
-- ========================================

/*
-- Example 1: Create/Update user profile manually
SELECT * FROM public.auto_create_user_profile(
    'user-uuid-here',
    'user@example.com',
    'John Doe',
    '+1234567890',
    'department-uuid-here',
    'user'
);

-- Example 2: Simple call
SELECT operation, message 
FROM public.auto_create_user_profile(
    'user-uuid-here',
    'user@example.com',
    'John Doe',
    '+1234567890',
    NULL,
    'user'
);
*/

-- ========================================
-- AUTOMATIC USER PROFILE MANAGEMENT FUNCTION
-- ========================================
-- This function automatically creates or updates user profiles
-- in the public.users table when a user is authenticated

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS public.ensure_user_profile();

-- Create the main function
CREATE OR REPLACE FUNCTION public.ensure_user_profile(
    p_user_id UUID,
    p_user_email TEXT,
    p_user_name TEXT DEFAULT NULL,
    p_user_contact_number TEXT DEFAULT NULL,
    p_user_department_id UUID DEFAULT NULL,
    p_user_role TEXT DEFAULT 'user',
    p_user_status TEXT DEFAULT 'active'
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
            status = COALESCE(p_user_status, existing_user.status, 'active'),
            updated_at = NOW()
        WHERE id = p_user_id;
        
        result_operation := 'updated';
        result_message := 'User profile updated successfully';
        
        -- Log the update
        INSERT INTO public.audit_logs (
            user_id, 
            action, 
            table_name, 
            old_values, 
            new_values, 
            created_at
        ) VALUES (
            p_user_id,
            'UPDATE',
            'users',
            row_to_json(existing_user),
            row_to_json(ROW(
                COALESCE(p_user_name, existing_user.name, SPLIT_PART(p_user_email, '@', 1)),
                p_user_email,
                COALESCE(p_user_contact_number, existing_user.contact_number),
                COALESCE(p_user_department_id, existing_user.department_id),
                COALESCE(p_user_role, existing_user.role, 'user'),
                COALESCE(p_user_status, existing_user.status, 'active'),
                NOW()
            )),
            NOW()
        );
        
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
            COALESCE(p_user_status, 'active'),
            NOW(),
            NOW()
        );
        
        result_operation := 'created';
        result_message := 'User profile created successfully';
        
        -- Log the creation
        INSERT INTO public.audit_logs (
            user_id, 
            action, 
            table_name, 
            new_values, 
            created_at
        ) VALUES (
            p_user_id,
            'INSERT',
            'users',
            row_to_json(ROW(
                p_user_id,
                COALESCE(p_user_name, SPLIT_PART(p_user_email, '@', 1), 'Unknown'),
                p_user_email,
                COALESCE(p_user_contact_number, ''),
                p_user_department_id,
                COALESCE(p_user_role, 'user'),
                COALESCE(p_user_status, 'active'),
                NOW(),
                NOW()
            )),
            NOW()
        );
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
        -- Log error
        INSERT INTO public.error_logs (
            error_message,
            error_detail,
            user_id,
            created_at
        ) VALUES (
            SQLERRM,
            SQLSTATE,
            p_user_id,
            NOW()
        );
        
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
-- TRIGGER FOR AUTOMATIC PROFILE CREATION
-- ========================================
-- This trigger automatically creates user profiles when new users are created in auth.users

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create the trigger function
CREATE OR REPLACE FUNCTION public.handle_new_user()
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
    
    -- Log the automatic creation
    INSERT INTO public.audit_logs (
        user_id, 
        action, 
        table_name, 
        new_values, 
        created_at
    ) VALUES (
        NEW.id,
        'AUTO_INSERT',
        'users',
        row_to_json(ROW(
            NEW.id,
            COALESCE(NEW.raw_user_meta_data->>'name', SPLIT_PART(NEW.email, '@', 1), 'Unknown'),
            NEW.email,
            COALESCE(NEW.raw_user_meta_data->>'contact_number', ''),
            NEW.raw_user_meta_data->>'department_id'::UUID,
            COALESCE(NEW.raw_user_meta_data->>'role', 'user'),
            'active',
            NOW(),
            NOW()
        )),
        NOW()
    );
    
    RETURN NEW;
END;
$$;

-- Create the trigger
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- ========================================
-- SUPPORTING TABLES (if they don't exist)
-- ========================================

-- Audit logs table
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    table_name TEXT NOT NULL,
    old_values JSONB,
    new_values JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Error logs table
CREATE TABLE IF NOT EXISTS public.error_logs (
    id BIGSERIAL PRIMARY KEY,
    error_message TEXT NOT NULL,
    error_detail TEXT,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ========================================
-- INDEXES FOR PERFORMANCE
-- ========================================

-- Index for audit logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);

-- Index for error logs
CREATE INDEX IF NOT EXISTS idx_error_logs_user_id ON public.error_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_error_logs_created_at ON public.error_logs(created_at);

-- ========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ========================================

-- Enable RLS on audit logs
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Policy for audit logs - users can only see their own logs
CREATE POLICY "Users can view own audit logs" ON public.audit_logs
    FOR SELECT USING (auth.uid() = user_id);

-- Policy for audit logs - service role can insert logs
CREATE POLICY "Service role can insert audit logs" ON public.audit_logs
    FOR INSERT WITH CHECK (true);

-- Enable RLS on error logs
ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;

-- Policy for error logs - users can only see their own logs
CREATE POLICY "Users can view own error logs" ON public.error_logs
    FOR SELECT USING (auth.uid() = user_id);

-- Policy for error logs - service role can insert logs
CREATE POLICY "Service role can insert error logs" ON public.error_logs
    FOR INSERT WITH CHECK (true);

-- ========================================
-- GRANTS
-- ========================================

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION public.ensure_user_profile TO authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user TO service_role;

-- Grant access to tables
GRANT SELECT, INSERT ON public.audit_logs TO service_role;
GRANT SELECT, INSERT ON public.error_logs TO service_role;
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT SELECT ON public.error_logs TO authenticated;

-- ========================================
-- USAGE EXAMPLES
-- ========================================

/*
-- Example 1: Create/Update user profile manually
SELECT * FROM public.ensure_user_profile(
    'user-uuid-here',
    'user@example.com',
    'John Doe',
    '+1234567890',
    'department-uuid-here',
    'user',
    'active'
);

-- Example 2: Call from application
SELECT operation, user_id, user_email, user_name, user_role, message 
FROM public.ensure_user_profile(
    auth.uid(),
    current_setting('app.current_user_email', ''),
    current_setting('app.current_user_name', NULL),
    current_setting('app.current_user_contact', NULL),
    current_setting('app.current_user_department', NULL)::UUID,
    current_setting('app.current_user_role', 'user'),
    'active'
);

-- Example 3: Check if user profile exists
SELECT COUNT(*) > 0 as profile_exists 
FROM public.users 
WHERE id = 'user-uuid-here';
*/

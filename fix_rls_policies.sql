-- ========================================
-- FIX RLS POLICIES - Remove Infinite Recursion
-- ========================================

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Departments: SuperAdmins can do everything" ON public.departments;
DROP POLICY IF EXISTS "Departments: Everyone can view" ON public.departments;
DROP POLICY IF EXISTS "Users: SuperAdmins can do everything" ON public.users;
DROP POLICY IF EXISTS "Users: Admins can view users in their department" ON public.users;
DROP POLICY IF EXISTS "Users: Users can view their own profile" ON public.users;
DROP POLICY IF EXISTS "Users: Users can update their own profile" ON public.users;

-- ========================================
-- FIXED DEPARTMENTS POLICIES
-- ========================================

-- Allow authenticated users to view departments
CREATE POLICY "Departments: Authenticated users can view" ON public.departments
    FOR SELECT USING (auth.role() = 'authenticated');

-- Allow superadmins to manage departments
CREATE POLICY "Departments: SuperAdmins can manage" ON public.departments
    FOR ALL USING (
        auth.role() = 'authenticated' 
        AND EXISTS (
            SELECT 1 FROM auth.users()
            WHERE users.id = auth.uid() 
            AND users.raw_user_meta_data->>'role' = 'superadmin'
        )
    );

-- ========================================
-- FIXED USERS POLICIES
-- ========================================

-- Allow users to view their own profile
CREATE POLICY "Users: View own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);

-- Allow users to update their own profile
CREATE POLICY "Users: Update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

-- Allow superadmins to manage all users
CREATE POLICY "Users: SuperAdmins can manage" ON public.users
    FOR ALL USING (
        auth.role() = 'authenticated' 
        AND EXISTS (
            SELECT 1 FROM auth.users()
            WHERE users.id = auth.uid() 
            AND users.raw_user_meta_data->>'role' = 'superadmin'
        )
    );

-- Allow admins to view users in their department (fixed recursion)
CREATE POLICY "Users: Admins can view department users" ON public.users
    FOR SELECT USING (
        auth.role() = 'authenticated'
        AND EXISTS (
            SELECT 1 FROM auth.users() current_user
            WHERE current_user.id = auth.uid() 
            AND current_user.raw_user_meta_data->>'role' = 'admin'
            AND current_user.raw_user_meta_data->>'department_id' = users.department_id::text
        )
    );

-- ========================================
-- TEMPORARY: Disable RLS for departments to fix immediate issue
-- ========================================
ALTER TABLE public.departments DISABLE ROW LEVEL SECURITY;

-- ========================================
-- FIX TRANSACTIONS TABLE RLS POLICIES
-- ========================================

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Transactions: Users can view their own transactions" ON public.transactions;
DROP POLICY IF EXISTS "Transactions: Admins can view transactions in their department" ON public.transactions;
DROP POLICY IF EXISTS "Transactions: SuperAdmins can do everything" ON public.transactions;

-- Create new policies with proper INSERT permissions for triggers
CREATE POLICY "Transactions: Users can view their own transactions" ON public.transactions
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Transactions: Admins can view transactions in their department" ON public.transactions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
            AND users.department_id = public.transactions.user_id
        )
    );

CREATE POLICY "Transactions: SuperAdmins can do everything" ON public.transactions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'superadmin'
        )
    );

-- Add a policy to allow the trigger function to insert transactions
-- This allows the system to insert transaction logs via triggers
CREATE POLICY "Transactions: Allow system inserts via triggers" ON public.transactions
    FOR INSERT WITH CHECK (true);

-- Grant necessary permissions
GRANT SELECT ON public.transactions TO authenticated;
GRANT INSERT ON public.transactions TO authenticated;
GRANT UPDATE ON public.transactions TO authenticated;
GRANT DELETE ON public.transactions TO authenticated;

-- ========================================
-- RE-ENABLE RLS with fixed policies
-- ========================================
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

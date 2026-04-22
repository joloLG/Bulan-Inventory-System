-- Fix RLS policies for transactions table to allow trigger inserts
-- This policy allows the system to insert transaction logs via triggers

-- Drop existing policies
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
-- This uses the service role key which bypasses RLS, but we need to ensure
-- the trigger can work properly
CREATE POLICY "Transactions: Allow system inserts via triggers" ON public.transactions
    FOR INSERT WITH CHECK (true);

-- Enable RLS on transactions table
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- Grant necessary permissions
GRANT SELECT ON public.transactions TO authenticated;
GRANT INSERT ON public.transactions TO authenticated;
GRANT UPDATE ON public.transactions TO authenticated;
GRANT DELETE ON public.transactions TO authenticated;

-- Grant service role permissions (for triggers)
GRANT ALL ON public.transactions TO service_role;

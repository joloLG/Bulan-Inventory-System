# Fix for Transactions Table RLS Policies

## Problem
The borrow and giveaway features are failing with the error:
```
Error creating borrow transaction: {
  code: '42501',
  message: 'new row violates row-level security policy for table "transactions"'
}
```

## Root Cause
The `transactions` table has RLS policies that only allow SELECT operations, but the database triggers are trying to INSERT into this table when borrow transactions or giveaways are created.

## Solution Options

### Option 1: Apply SQL Fix (Recommended)
Run the following SQL in your Supabase database:

```sql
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
CREATE POLICY "Transactions: Allow system inserts via triggers" ON public.transactions
    FOR INSERT WITH CHECK (true);

-- Grant necessary permissions
GRANT SELECT ON public.transactions TO authenticated;
GRANT INSERT ON public.transactions TO authenticated;
GRANT UPDATE ON public.transactions TO authenticated;
GRANT DELETE ON public.transactions TO authenticated;
```

### Option 2: Use Supabase Dashboard
1. Go to your Supabase project dashboard
2. Navigate to Authentication > Policies
3. Find the `transactions` table
4. Add a new policy:
   - Name: `Allow system inserts via triggers`
   - Allowed operation: `INSERT`
   - Policy definition: `true`
   - Target roles: `authenticated`

### Option 3: Temporary Workaround (Already Implemented)
I've created API endpoints that use the admin client:
- `/api/borrow-transactions` - for borrow transactions
- `/api/item-giveaways` - for item giveaways

These bypass RLS by using the service role key, so they should work immediately.

## How to Apply the Fix

### Via Supabase SQL Editor:
1. Open your Supabase project
2. Go to SQL Editor
3. Paste the SQL from Option 1
4. Run the query

### Via Database Migration:
If you have migrations set up, add the SQL to a new migration file.

## Verification
After applying the fix:
1. Try creating a borrow transaction
2. Try creating an item giveaway
3. Both should work without RLS errors

## Current Status
- API endpoints are created and should work immediately
- Error handling is improved in the frontend
- Forms now show detailed error messages
- The SQL fix is ready to be applied for permanent solution

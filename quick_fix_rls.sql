-- ========================================
-- QUICK FIX: Disable RLS for departments to resolve infinite recursion
-- ========================================

-- Disable RLS on departments table to fix immediate issue
ALTER TABLE public.departments DISABLE ROW LEVEL SECURITY;

-- You can re-enable RLS later with proper policies after fixing the recursion issue

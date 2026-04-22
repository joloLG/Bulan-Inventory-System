# User Dashboard Database Connection Test

## Overview

This document explains how to verify that the User Dashboard is properly connected to the database and working correctly.

## Prerequisites

1. **Environment Variables**: Make sure your `.env.local` file is configured with:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   ```

2. **Database Schema**: Ensure the database has been set up with the schema from `database_schema.sql`

3. **User Account**: You need a confirmed user account to test the dashboard

## Testing Steps

### 1. Test Supabase Connection

```bash
# Test basic Supabase connection
curl http://localhost:3000/api/test-supabase
```

Expected response:
```json
{
  "success": true,
  "message": "Supabase connection successful",
  "data": {
    "environment": {
      "hasUrl": true,
      "hasAnonKey": true,
      "hasServiceKey": true
    },
    "auth": "Auth service accessible",
    "session": "No active session"
  }
}
```

### 2. Test Dashboard Functionality

```bash
# Test dashboard with a specific user ID
curl "http://localhost:3000/api/test-dashboard?userId=YOUR_USER_ID"
```

To get a user ID, you can:
1. Register a new user and check the auth system
2. Look at the `users` table in your Supabase database
3. Use the Supabase auth.users table

Expected response structure:
```json
{
  "success": true,
  "message": "Dashboard test completed: X passed, Y failed, Z warnings",
  "results": {
    "user": "user_id_here",
    "tests": {
      "auth": { "status": "passed", ... },
      "profile": { "status": "passed", ... },
      "categories": { "status": "passed", ... },
      "items": { "status": "passed", ... },
      "fullDashboard": { "status": "passed", ... }
    },
    "summary": {
      "passed": 5,
      "failed": 0,
      "warnings": 0
    }
  }
}
```

### 3. Manual Dashboard Test

1. **Register a User**:
   - Go to `http://localhost:3000/register`
   - Fill out the registration form
   - Check your email for confirmation (or use Supabase dashboard to confirm)

2. **Login**:
   - Go to `http://localhost:3000/login`
   - Login with your confirmed user

3. **Test Dashboard**:
   - You should be redirected to `http://localhost:3000/user/dashboard`
   - The dashboard should load without errors
   - Stats cards should show (even if zero values)
   - You should be able to add categories, locations, and items

## Common Issues and Solutions

### Issue: "Missing Supabase environment variables"
**Solution**: Copy `env-example.txt` to `.env.local` and fill in your Supabase credentials

### Issue: "User profile not found"
**Cause**: User hasn't confirmed their email yet
**Solution**: 
- Check email for confirmation link
- Or manually confirm in Supabase dashboard
- The user profile is only created after email confirmation

### Issue: "Database connection failed"
**Cause**: 
- Wrong Supabase URL or keys
- Network connectivity issues
- Supabase project not active

**Solution**:
- Verify environment variables
- Check Supabase project status
- Test network connectivity

### Issue: "RLS policy violations"
**Cause**: Row Level Security policies blocking access
**Solution**:
- Ensure RLS policies are properly configured
- Check that user has a profile in the `users` table
- Verify user role and status

## Dashboard Features to Test

### Basic Functionality
- [ ] Dashboard loads without errors
- [ ] Stats cards display correctly
- [ ] Search functionality works
- [ ] Tab navigation works

### Data Operations
- [ ] Add Category
- [ ] Add Location  
- [ ] Add Item
- [ ] Add Borrower
- [ ] Create Borrow Transaction
- [ ] Create Item Giveaway

### Data Display
- [ ] Items table shows correct data
- [ ] Categories are properly linked
- [ ] Locations are properly linked
- [ ] Stock status indicators work

### Export Features
- [ ] CSV export works
- [ ] Data formatting is correct

## Database Tables Verification

Check these tables in your Supabase dashboard:

1. **users** - User profiles (should only contain confirmed users)
2. **categories** - User's categories
3. **item_classes** - User's item classes
4. **locations** - User's storage locations
5. **items** - User's inventory items
6. **borrowers** - User's borrowers list
7. **borrow_transactions** - User's borrowing records
8. **item_giveaways** - User's giveaway records

## Performance Tips

1. **Index Usage**: Ensure proper indexes exist on user_id columns
2. **RLS Efficiency**: RLS policies should be optimized for user filtering
3. **Data Loading**: Dashboard loads data in parallel for better performance
4. **Caching**: Consider implementing caching for frequently accessed data

## Next Steps

Once the dashboard is working:
1. Add more comprehensive error handling
2. Implement data validation
3. Add bulk operations
4. Create reporting features
5. Add notifications for low stock items

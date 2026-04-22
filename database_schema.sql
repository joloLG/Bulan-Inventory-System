-- ========================================
-- BULAN INVENTORY SYSTEM DATABASE SCHEMA
-- Complete SQL for Supabase with RLS Policies
-- Senior Developer Implementation
-- ========================================

-- Enable UUID extension for primary keys
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================
-- DEPARTMENTS TABLE
-- ========================================
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_departments_name ON public.departments(name);

-- ========================================
-- USERS TABLE (Authentication + Profile)
-- ========================================
CREATE TABLE IF NOT EXISTS public.users (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    contact_number TEXT,
    department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'admin', 'superadmin')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'banned')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_department_id ON public.users(department_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_users_status ON public.users(status);

-- ========================================
-- CATEGORIES TABLE
-- ========================================
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories(user_id);
CREATE INDEX IF NOT EXISTS idx_categories_name ON public.categories(name);

-- ========================================
-- ITEM CLASSES TABLE
-- ========================================
CREATE TABLE IF NOT EXISTS public.item_classes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_item_classes_user_id ON public.item_classes(user_id);
CREATE INDEX IF NOT EXISTS idx_item_classes_category_id ON public.item_classes(category_id);
CREATE INDEX IF NOT EXISTS idx_item_classes_name ON public.item_classes(name);

-- ========================================
-- LOCATIONS TABLE
-- ========================================
CREATE TABLE IF NOT EXISTS public.locations (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_locations_user_id ON public.locations(user_id);
CREATE INDEX IF NOT EXISTS idx_locations_name ON public.locations(name);

-- ========================================
-- ITEMS TABLE
-- ========================================
CREATE TABLE IF NOT EXISTS public.items (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
    class_id UUID NOT NULL REFERENCES public.item_classes(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    quantity INTEGER NOT NULL DEFAULT 0,
    minimum_stock INTEGER NOT NULL DEFAULT 0,
    unit TEXT,
    item_number TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_items_user_id ON public.items(user_id);
CREATE INDEX IF NOT EXISTS idx_items_category_id ON public.items(category_id);
CREATE INDEX IF NOT EXISTS idx_items_class_id ON public.items(class_id);
CREATE INDEX IF NOT EXISTS idx_items_location_id ON public.items(location_id);
CREATE INDEX IF NOT EXISTS idx_items_name ON public.items(name);
CREATE INDEX IF NOT EXISTS idx_items_item_number ON public.items(item_number);
CREATE INDEX IF NOT EXISTS idx_items_quantity ON public.items(quantity);

-- ========================================
-- BORROWERS TABLE
-- ========================================
CREATE TABLE IF NOT EXISTS public.borrowers (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    contact_number TEXT,
    email TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_borrowers_user_id ON public.borrowers(user_id);
CREATE INDEX IF NOT EXISTS idx_borrowers_name ON public.borrowers(name);
CREATE INDEX IF NOT EXISTS idx_borrowers_contact_number ON public.borrowers(contact_number);

-- ========================================
-- BORROW TRANSACTIONS TABLE
-- ========================================
CREATE TABLE IF NOT EXISTS public.borrow_transactions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    borrower_id UUID NOT NULL REFERENCES public.borrowers(id) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
    quantity_borrowed INTEGER NOT NULL,
    borrow_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    return_date TIMESTAMP WITH TIME ZONE,
    status TEXT NOT NULL DEFAULT 'borrowed' CHECK (status IN ('borrowed', 'returned')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_borrow_transactions_user_id ON public.borrow_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_borrow_transactions_borrower_id ON public.borrow_transactions(borrower_id);
CREATE INDEX IF NOT EXISTS idx_borrow_transactions_item_id ON public.borrow_transactions(item_id);
CREATE INDEX IF NOT EXISTS idx_borrow_transactions_status ON public.borrow_transactions(status);
CREATE INDEX IF NOT EXISTS idx_borrow_transactions_borrow_date ON public.borrow_transactions(borrow_date);

-- ========================================
-- ITEM GIVEAWAYS TABLE
-- ========================================
CREATE TABLE IF NOT EXISTS public.item_giveaways (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    person_name TEXT NOT NULL,
    contact_number TEXT NOT NULL,
    item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL,
    date_requested DATE NOT NULL,
    date_given DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_item_giveaways_user_id ON public.item_giveaways(user_id);
CREATE INDEX IF NOT EXISTS idx_item_giveaways_item_id ON public.item_giveaways(item_id);
CREATE INDEX IF NOT EXISTS idx_item_giveaways_date_given ON public.item_giveaways(date_given);

-- ========================================
-- TRANSACTIONS TABLE (Unified transaction log)
-- ========================================
CREATE TABLE IF NOT EXISTS public.transactions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('borrow', 'return', 'giveaway')),
    item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL,
    reference_id UUID, -- References borrow_transactions or item_giveaways
    person_name TEXT,
    transaction_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON public.transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_item_id ON public.transactions(item_id);
CREATE INDEX IF NOT EXISTS idx_transactions_transaction_date ON public.transactions(transaction_date);

-- ========================================
-- TRIGGERS FOR UPDATED_AT
-- ========================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to all tables with updated_at
CREATE TRIGGER handle_departments_updated_at
    BEFORE UPDATE ON public.departments
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_users_updated_at
    BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_categories_updated_at
    BEFORE UPDATE ON public.categories
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_item_classes_updated_at
    BEFORE UPDATE ON public.item_classes
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_locations_updated_at
    BEFORE UPDATE ON public.locations
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_items_updated_at
    BEFORE UPDATE ON public.items
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_borrowers_updated_at
    BEFORE UPDATE ON public.borrowers
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_borrow_transactions_updated_at
    BEFORE UPDATE ON public.borrow_transactions
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_item_giveaways_updated_at
    BEFORE UPDATE ON public.item_giveaways
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ========================================
-- ROW LEVEL SECURITY (RLS) SETUP
-- ========================================

-- Enable RLS on all tables
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.borrowers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.borrow_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_giveaways ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- ========================================
-- RLS POLICIES

-- DEPARTMENTS POLICIES
CREATE POLICY "Departments: SuperAdmins can do everything" ON public.departments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'superadmin'
        )
    );

CREATE POLICY "Departments: Everyone can view" ON public.departments
    FOR SELECT USING (true);

-- USERS POLICIES
CREATE POLICY "Users: SuperAdmins can do everything" ON public.users
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'superadmin'
        )
    );

CREATE POLICY "Users: Admins can view users in their department" ON public.users
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
            AND users.department_id = public.users.department_id
        )
    );

CREATE POLICY "Users: Users can view their own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users: Users can update their own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

-- CATEGORIES POLICIES
CREATE POLICY "Categories: Users can manage their own categories" ON public.categories
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Categories: Admins can view categories in their department" ON public.categories
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
            AND users.department_id = public.categories.user_id
        )
    );

CREATE POLICY "Categories: SuperAdmins can do everything" ON public.categories
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'superadmin'
        )
    );

-- ITEM CLASSES POLICIES
CREATE POLICY "Item Classes: Users can manage their own classes" ON public.item_classes
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Item Classes: Admins can view classes in their department" ON public.item_classes
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
            AND users.department_id = public.item_classes.user_id
        )
    );

CREATE POLICY "Item Classes: SuperAdmins can do everything" ON public.item_classes
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'superadmin'
        )
    );

-- LOCATIONS POLICIES
CREATE POLICY "Locations: Users can manage their own locations" ON public.locations
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Locations: Admins can view locations in their department" ON public.locations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
            AND users.department_id = public.locations.user_id
        )
    );

CREATE POLICY "Locations: SuperAdmins can do everything" ON public.locations
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'superadmin'
        )
    );

-- ITEMS POLICIES
CREATE POLICY "Items: Users can manage their own items" ON public.items
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Items: Admins can view items in their department" ON public.items
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
            AND users.department_id = public.items.user_id
        )
    );

CREATE POLICY "Items: SuperAdmins can do everything" ON public.items
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'superadmin'
        )
    );

-- BORROWERS POLICIES
CREATE POLICY "Borrowers: Users can manage their own borrowers" ON public.borrowers
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Borrowers: Admins can view borrowers in their department" ON public.borrowers
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
            AND users.department_id = public.borrowers.user_id
        )
    );

CREATE POLICY "Borrowers: SuperAdmins can do everything" ON public.borrowers
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'superadmin'
        )
    );

-- BORROW TRANSACTIONS POLICIES
CREATE POLICY "Borrow Transactions: Users can manage their own transactions" ON public.borrow_transactions
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Borrow Transactions: Admins can view transactions in their department" ON public.borrow_transactions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
            AND users.department_id = public.borrow_transactions.user_id
        )
    );

CREATE POLICY "Borrow Transactions: SuperAdmins can do everything" ON public.borrow_transactions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'superadmin'
        )
    );

-- ITEM GIVEAWAYS POLICIES
CREATE POLICY "Item Giveaways: Users can manage their own giveaways" ON public.item_giveaways
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Item Giveaways: Admins can view giveaways in their department" ON public.item_giveaways
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
            AND users.department_id = public.item_giveaways.user_id
        )
    );

CREATE POLICY "Item Giveaways: SuperAdmins can do everything" ON public.item_giveaways
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = auth.uid() 
            AND users.role = 'superadmin'
        )
    );

-- TRANSACTIONS POLICIES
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

-- ========================================
-- FUNCTIONS FOR AUTOMATIC TRANSACTION LOGGING
-- ========================================

CREATE OR REPLACE FUNCTION public.log_transaction()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_TABLE_NAME = 'borrow_transactions' THEN
        IF TG_OP = 'INSERT' THEN
            INSERT INTO public.transactions (user_id, type, item_id, quantity, reference_id, person_name)
            VALUES (
                NEW.user_id, 
                'borrow', 
                NEW.item_id, 
                NEW.quantity_borrowed, 
                NEW.id, 
                (SELECT name FROM public.borrowers WHERE id = NEW.borrower_id)
            );
            RETURN NEW;
        ELSIF TG_OP = 'UPDATE' AND OLD.status = 'borrowed' AND NEW.status = 'returned' THEN
            INSERT INTO public.transactions (user_id, type, item_id, quantity, reference_id, person_name)
            VALUES (
                NEW.user_id, 
                'return', 
                NEW.item_id, 
                NEW.quantity_borrowed, 
                NEW.id, 
                (SELECT name FROM public.borrowers WHERE id = NEW.borrower_id)
            );
            RETURN NEW;
        END IF;
    ELSIF TG_TABLE_NAME = 'item_giveaways' THEN
        IF TG_OP = 'INSERT' THEN
            INSERT INTO public.transactions (user_id, type, item_id, quantity, reference_id, person_name)
            VALUES (
                NEW.user_id, 
                'giveaway', 
                NEW.item_id, 
                NEW.quantity, 
                NEW.id, 
                NEW.person_name
            );
            RETURN NEW;
        END IF;
    END IF;
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for automatic transaction logging
CREATE TRIGGER log_borrow_transaction
    AFTER INSERT OR UPDATE ON public.borrow_transactions
    FOR EACH ROW EXECUTE FUNCTION public.log_transaction();

CREATE TRIGGER log_item_giveaway
    AFTER INSERT ON public.item_giveaways
    FOR EACH ROW EXECUTE FUNCTION public.log_transaction();

-- ========================================
-- SAMPLE DATA INSERTION (Optional - for testing)
-- ========================================

-- Insert a sample department
INSERT INTO public.departments (name, description) VALUES 
('Information Technology', 'IT Department for all tech-related inventory');

-- Insert sample users (these would normally be created through Supabase Auth)
INSERT INTO public.users (email, name, contact_number, department_id, role, status) VALUES 
('admin@bulaninventory.com', 'System Administrator', '+1234567890', 
 (SELECT id FROM public.departments WHERE name = 'Information Technology' LIMIT 1), 
 'superadmin', 'active');

-- ========================================
-- VIEWS FOR COMMON QUERIES
-- ========================================

-- View for user dashboard stats
CREATE OR REPLACE VIEW public.user_dashboard_stats AS
SELECT 
    u.id as user_id,
    (SELECT COUNT(*) FROM public.items i WHERE i.user_id = u.id) as total_items,
    (SELECT COUNT(*) FROM public.items i WHERE i.user_id = u.id AND i.quantity <= i.minimum_stock) as low_stock_items,
    (SELECT COUNT(*) FROM public.borrow_transactions bt WHERE bt.user_id = u.id AND bt.status = 'borrowed') as borrowed_items,
    (SELECT COUNT(*) FROM public.transactions t WHERE t.user_id = u.id) as total_transactions
FROM public.users u WHERE u.role IN ('user', 'admin');

-- View for department stats
CREATE OR REPLACE VIEW public.department_stats AS
SELECT 
    d.id as department_id,
    d.name as department_name,
    (SELECT COUNT(*) FROM public.users u WHERE u.department_id = d.id AND u.status = 'active') as active_users,
    (SELECT COUNT(*) FROM public.users u WHERE u.department_id = d.id AND u.status = 'suspended') as suspended_users,
    (SELECT COUNT(*) FROM public.users u WHERE u.department_id = d.id AND u.status = 'banned') as banned_users,
    (SELECT COUNT(*) FROM public.items i 
     JOIN public.users u ON i.user_id = u.id 
     WHERE u.department_id = d.id) as total_items
FROM public.departments d;

-- ========================================
-- COMPLETION
-- ========================================

-- The database schema is now complete with:
-- 1. All required tables with proper relationships
-- 2. Indexes for performance optimization
-- 3. Row Level Security policies for data protection
-- 4. Triggers for automatic timestamp updates
-- 5. Transaction logging functionality
-- 6. Views for common dashboard statistics
-- 7. Proper constraints and data validation

-- Ready for connection with the Next.js frontend!

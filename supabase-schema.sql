-- Supabase Database Schema
-- Run this in your Supabase SQL Editor to set up your tables, triggers, and RLS policies.

-- 1. Create PROFILES table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT NOT NULL,
    full_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Create PROJECTS table
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL DEFAULT auth.uid(),
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- 3. Create EXPENSES table
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL DEFAULT auth.uid(),
    description TEXT NOT NULL,
    amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    receipt_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;


-- =======================================================
-- ROW LEVEL SECURITY (RLS) POLICIES (Opsyen A - Private)
-- =======================================================

-- Profiles policies
CREATE POLICY "Allow users to view own profile" 
    ON public.profiles FOR SELECT 
    USING (auth.uid() = id);

CREATE POLICY "Allow users to update own profile" 
    ON public.profiles FOR UPDATE 
    USING (auth.uid() = id);

-- Projects policies (Only owner can read/write)
CREATE POLICY "Allow users to manage own projects" 
    ON public.projects FOR ALL 
    USING (auth.uid() = user_id) 
    WITH CHECK (auth.uid() = user_id);

-- Expenses policies (Only owner can read/write)
CREATE POLICY "Allow users to manage own expenses" 
    ON public.expenses FOR ALL 
    USING (auth.uid() = user_id) 
    WITH CHECK (auth.uid() = user_id);


-- =======================================================
-- AUTOMATIC PROFILE CREATION ON SIGNUP TRIGGER
-- =======================================================

-- Create a function that inserts a profile row when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'full_name', '')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger the function after every insert on auth.users
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- =======================================================
-- STORAGE BUCKET POLICIES FOR RECEIPTS
-- =======================================================
-- Note: Make sure to create a bucket named 'receipts' in your Supabase Storage dashboard first.
-- The policies below allow authenticated users to manage their own folder inside the 'receipts' bucket.

-- Policy to allow authenticated users to upload files to their own folder:
-- target path pattern: 'receipts/owner_id/filename'
-- (Supabase handles this inside the storage.objects table)

-- 1. Select Policy
-- CREATE POLICY "Allow authenticated users to view receipts"
-- ON storage.objects FOR SELECT
-- TO authenticated
-- USING (bucket_id = 'receipts');

-- 2. Insert Policy
-- CREATE POLICY "Allow authenticated users to upload receipts"
-- ON storage.objects FOR INSERT
-- TO authenticated
-- WITH CHECK (bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 3. Delete Policy
-- CREATE POLICY "Allow authenticated users to delete own receipts"
-- ON storage.objects FOR DELETE
-- TO authenticated
-- USING (bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ====================================================================
-- BAMBOO BITES: PROMOTE OR ASSIGN USER ROLE IN SUPABASE
-- Run this in Supabase SQL Editor if you want to make an existing
-- user an Owner (admin), Dining Captain (waiter), or Kitchen Chef!
-- ====================================================================

-- 1. Promote a user by email to Owner ('admin'):
-- Replace 'owner@example.com' with the email you signed up with:
DO $$
DECLARE
  v_user_id UUID;
  v_target_email TEXT := 'muhammadhaseeb6126@gmail.com'; -- << REPLACE WITH YOUR EMAIL
BEGIN
  SELECT id INTO v_user_id FROM auth.users WHERE email = v_target_email;

  IF v_user_id IS NOT NULL THEN
    -- Auto-confirm email so sign in works immediately without email service setup:
    -- Note: `confirmed_at` is a generated column, so only `email_confirmed_at` is set.
    UPDATE auth.users 
    SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
    WHERE id = v_user_id;

    INSERT INTO public.profiles (id, full_name, role, is_active)
    VALUES (v_user_id, 'Restaurant Owner', 'admin', true)
    ON CONFLICT (id) DO UPDATE SET
      role = 'admin',
      is_active = true;
    RAISE NOTICE 'User % successfully promoted to Owner (admin) and email confirmed!', v_target_email;
  ELSE
    RAISE NOTICE 'No user found with email %. Sign up via Supabase Auth first, then run this script.', v_target_email;
  END IF;
END $$;

-- 2. Verify all current staff profiles and roles:
SELECT 
  p.id,
  p.full_name,
  p.role,
  p.phone,
  p.is_active,
  u.email
FROM public.profiles p
LEFT JOIN auth.users u ON u.id = p.id
ORDER BY p.created_at ASC;

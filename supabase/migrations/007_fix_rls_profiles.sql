-- Migration 007: corrigir RLS profiles — remover subquery recursiva

DROP POLICY IF EXISTS "Admin can read all profiles" ON public.profiles;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid());

GRANT ALL ON public.profiles TO service_role;

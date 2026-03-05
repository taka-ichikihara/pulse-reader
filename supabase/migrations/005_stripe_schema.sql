-- ============================================================
-- Migration 005: Stripe Subscription Schema
-- ============================================================

-- ============================================================
-- PROFILES — adicionar colunas de billing
-- ============================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS stripe_customer_id    TEXT,
  ADD COLUMN IF NOT EXISTS subscription_status   TEXT NOT NULL DEFAULT 'trialing'
    CONSTRAINT profiles_subscription_status_check
      CHECK (subscription_status IN ('trialing', 'active', 'past_due', 'canceled', 'paused')),
  ADD COLUMN IF NOT EXISTS trial_ends_at         TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS subscription_ends_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS plan                  TEXT NOT NULL DEFAULT 'free'
    CONSTRAINT profiles_plan_check
      CHECK (plan IN ('free', 'monthly', 'annual')),
  ADD COLUMN IF NOT EXISTS is_admin              BOOLEAN NOT NULL DEFAULT FALSE;

-- Índice para queries do admin dashboard (filtragem por status)
CREATE INDEX IF NOT EXISTS profiles_subscription_status_idx
  ON public.profiles (subscription_status);

-- Índice único para lookup por stripe_customer_id (webhook handler)
CREATE UNIQUE INDEX IF NOT EXISTS profiles_stripe_customer_id_idx
  ON public.profiles (stripe_customer_id)
  WHERE stripe_customer_id IS NOT NULL;

-- ============================================================
-- SUBSCRIPTION_EVENTS — log de eventos do Stripe (webhooks)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.subscription_events (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID        REFERENCES public.profiles(id) ON DELETE SET NULL,
  stripe_event_id  TEXT        UNIQUE NOT NULL,
  event_type       TEXT        NOT NULL,
  payload          JSONB,
  processed_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.subscription_events ENABLE ROW LEVEL SECURITY;

-- Apenas service_role pode inserir/ler eventos (webhook usa service key)
CREATE POLICY "Service role manages subscription events"
  ON public.subscription_events
  USING (FALSE); -- usuários comuns nunca acessam diretamente

-- Grants para service_role (webhook handler)
GRANT ALL ON public.subscription_events TO service_role;

-- ============================================================
-- RLS — política admin para profiles
-- ============================================================

-- Admin pode ver todos os profiles (para o dashboard)
CREATE POLICY "Admin can read all profiles"
  ON public.profiles FOR SELECT
  USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles admin_check
      WHERE admin_check.id = auth.uid()
        AND admin_check.is_admin = TRUE
    )
  );

-- Nota: a policy "Users can view own profile" original ainda existe.
-- O Supabase usa OR entre políticas SELECT do mesmo tipo,
-- portanto remover a original evita duplicação lógica.
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;

-- ============================================================
-- SEED — definir admin para taka.ichikihara@gmail.com
-- ============================================================

DO $$
DECLARE
  v_user_id UUID;
BEGIN
  -- Buscar o user_id pelo email na tabela auth.users
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = 'taka.ichikihara@gmail.com'
  LIMIT 1;

  IF v_user_id IS NOT NULL THEN
    UPDATE public.profiles
    SET is_admin = TRUE
    WHERE id = v_user_id;

    RAISE NOTICE 'Admin definido para taka.ichikihara@gmail.com (id: %)', v_user_id;
  ELSE
    RAISE NOTICE 'Usuário taka.ichikihara@gmail.com ainda não existe — is_admin será aplicado no primeiro login';
  END IF;
END;
$$;

-- ============================================================
-- TRIGGER — garantir is_admin=TRUE no insert se email for admin
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_admin_on_insert()
RETURNS TRIGGER AS $$
BEGIN
  -- Se o usuário sendo inserido no profiles é o admin conhecido, garantir flag
  IF EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = NEW.id
      AND email = 'taka.ichikihara@gmail.com'
  ) THEN
    NEW.is_admin := TRUE;
  END IF;

  -- Definir trial_ends_at na criação do profile (7 dias)
  IF NEW.trial_ends_at IS NULL THEN
    NEW.trial_ends_at := NOW() + INTERVAL '7 days';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Dropar trigger anterior se existir (idempotência)
DROP TRIGGER IF EXISTS on_profile_insert_set_defaults ON public.profiles;

CREATE TRIGGER on_profile_insert_set_defaults
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_admin_on_insert();

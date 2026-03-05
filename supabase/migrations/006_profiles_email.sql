-- Migration 006: adicionar email em profiles para facilitar admin queries

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email TEXT;

-- Backfill emails existentes
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id AND p.email IS NULL;

-- Atualizar trigger para salvar email no insert
CREATE OR REPLACE FUNCTION public.handle_admin_on_insert()
RETURNS TRIGGER AS $$
BEGIN
  -- Salvar email do usuário
  SELECT email INTO NEW.email
  FROM auth.users WHERE id = NEW.id;

  -- Admin fixo
  IF NEW.email = 'taka.ichikihara@gmail.com' THEN
    NEW.is_admin := TRUE;
  END IF;

  -- Trial 7 dias
  IF NEW.trial_ends_at IS NULL THEN
    NEW.trial_ends_at := NOW() + INTERVAL '7 days';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

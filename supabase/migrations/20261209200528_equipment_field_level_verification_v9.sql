-- SHOW OS Equipment Library v9: auditable, field-level verification evidence.
ALTER TABLE public.equipment_products
  ADD COLUMN IF NOT EXISTS verification_notes text,
  ADD COLUMN IF NOT EXISTS verification_evidence_url text,
  ADD COLUMN IF NOT EXISTS verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.equipment_specs
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS verification_notes text,
  ADD COLUMN IF NOT EXISTS evidence_url text,
  ADD COLUMN IF NOT EXISTS verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

UPDATE public.equipment_specs
SET verification_status = CASE WHEN verified THEN 'source_checked' ELSE 'unverified' END
WHERE verification_status IS DISTINCT FROM CASE WHEN verified THEN 'source_checked' ELSE 'unverified' END;

ALTER TABLE public.equipment_products
  DROP CONSTRAINT IF EXISTS equipment_products_verification_status_check;
ALTER TABLE public.equipment_products
  ADD CONSTRAINT equipment_products_verification_status_check
  CHECK (verification_status IN ('unverified','source_checked','manufacturer_verified','community_verified','disputed'));

ALTER TABLE public.equipment_specs
  DROP CONSTRAINT IF EXISTS equipment_specs_verification_status_check;
ALTER TABLE public.equipment_specs
  ADD CONSTRAINT equipment_specs_verification_status_check
  CHECK (verification_status IN ('unverified','source_checked','manufacturer_verified','community_verified','disputed'));

ALTER TABLE public.equipment_specs
  DROP CONSTRAINT IF EXISTS equipment_specs_verified_evidence_check;
ALTER TABLE public.equipment_specs
  ADD CONSTRAINT equipment_specs_verified_evidence_check
  CHECK (
    (verified = false AND verification_status NOT IN ('source_checked','manufacturer_verified'))
    OR
    (verified = true AND verification_status IN ('source_checked','manufacturer_verified') AND verified_at IS NOT NULL AND evidence_url IS NOT NULL)
  );

CREATE INDEX IF NOT EXISTS equipment_products_verification_status_idx ON public.equipment_products(verification_status);
CREATE INDEX IF NOT EXISTS equipment_specs_verification_status_idx ON public.equipment_specs(verification_status);
CREATE INDEX IF NOT EXISTS equipment_specs_verified_by_idx ON public.equipment_specs(verified_by);

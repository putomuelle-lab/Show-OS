-- SHOW OS Equipment Library v11: PostgreSQL CHECK treats NULL as unknown; require explicit non-null evidence URLs.
ALTER TABLE public.equipment_products
  DROP CONSTRAINT IF EXISTS equipment_products_verification_evidence_check;
ALTER TABLE public.equipment_products
  ADD CONSTRAINT equipment_products_verification_evidence_check
  CHECK (
    verification_status IN ('unverified','disputed')
    OR (
      verification_status IN ('source_checked','manufacturer_verified','community_verified')
      AND last_verified_at IS NOT NULL
      AND verification_evidence_url IS NOT NULL
      AND verification_evidence_url ~* '^https?://'
    )
  );

ALTER TABLE public.equipment_specs
  DROP CONSTRAINT IF EXISTS equipment_specs_verified_evidence_check;
ALTER TABLE public.equipment_specs
  ADD CONSTRAINT equipment_specs_verified_evidence_check
  CHECK (
    (verified = true AND verification_status IN ('source_checked','manufacturer_verified') AND verified_at IS NOT NULL AND evidence_url IS NOT NULL AND evidence_url ~* '^https?://')
    OR
    (verified = false AND verification_status IN ('unverified','disputed'))
    OR
    (verified = false AND verification_status = 'community_verified' AND verified_at IS NOT NULL AND evidence_url IS NOT NULL AND evidence_url ~* '^https?://')
  );

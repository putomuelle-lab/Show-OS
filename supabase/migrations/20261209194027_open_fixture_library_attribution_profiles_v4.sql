-- Open Fixture Library source attribution and idempotent profile identity
ALTER TABLE public.equipment_profiles ADD COLUMN IF NOT EXISTS source_record_id text;
CREATE UNIQUE INDEX IF NOT EXISTS equipment_profiles_source_identity_idx
ON public.equipment_profiles(source_id,source_record_id,profile_type)
WHERE source_id IS NOT NULL AND source_record_id IS NOT NULL;
UPDATE public.equipment_sources
SET enabled=true,reuse_policy='attribution',license_name='MIT License',
    license_url='https://github.com/OpenLightingProject/open-fixture-library/blob/master/LICENSE',
    notes='MIT-licensed fixture definitions. Preserve copyright and MIT attribution; SHOW OS stores product identity plus links/checksums to source profile files. No images or unrelated repository assets mirrored.'
WHERE source_key='open-fixture-library';

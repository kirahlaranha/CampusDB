CREATE SCHEMA IF NOT EXISTS private;

CREATE TABLE IF NOT EXISTS private.posting_receipts (
  post_id UUID PRIMARY KEY
);

REVOKE ALL ON private.posting_receipts
FROM PUBLIC, anon, authenticated;

ALTER TABLE public.portal_postings
ADD COLUMN IF NOT EXISTS revision INTEGER NOT NULL DEFAULT 1;

CREATE OR REPLACE FUNCTION private.guard_posting_write()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO private.posting_receipts (post_id)
    VALUES (NEW.id);

    NEW.revision := 1;
  ELSE
    NEW.id := OLD.id;
    NEW.revision := OLD.revision + 1;
    NEW.updated_at := clock_timestamp();
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE
ON FUNCTION private.guard_posting_write()
FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER guard_posting_write
BEFORE INSERT OR UPDATE
ON public.portal_postings
FOR EACH ROW
EXECUTE FUNCTION private.guard_posting_write();

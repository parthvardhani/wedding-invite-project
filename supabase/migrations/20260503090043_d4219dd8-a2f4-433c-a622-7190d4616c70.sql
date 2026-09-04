
CREATE TABLE public.invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  edit_token text UNIQUE NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  recovery_email text,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX invites_slug_idx ON public.invites(slug);
CREATE INDEX invites_edit_token_idx ON public.invites(edit_token);

ALTER TABLE public.invites ENABLE ROW LEVEL SECURITY;

-- Anyone can read published invites (by slug, public site)
CREATE POLICY "Public can view published invites"
  ON public.invites FOR SELECT
  USING (published = true);

-- Anyone can insert a new draft (no auth model)
CREATE POLICY "Anyone can create invites"
  ON public.invites FOR INSERT
  WITH CHECK (true);

-- Updates only via service-role server function (no public update policy)

-- Storage bucket for uploaded gallery photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('invite-media', 'invite-media', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read invite-media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'invite-media');

CREATE POLICY "Anyone can upload invite-media"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'invite-media');

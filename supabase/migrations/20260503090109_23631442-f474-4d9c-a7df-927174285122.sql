
DROP POLICY IF EXISTS "Anyone can create invites" ON public.invites;
DROP POLICY IF EXISTS "Public read invite-media" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload invite-media" ON storage.objects;

-- Files are accessed by direct public URL (bucket public=true). No list policy needed.

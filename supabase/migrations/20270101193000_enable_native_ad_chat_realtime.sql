-- Enable authenticated, RLS-filtered live delivery for ad-linked conversations.
-- The existing SELECT policies restrict each user to conversations/messages they participate in.
alter publication supabase_realtime add table public.ad_messages;
alter publication supabase_realtime add table public.ad_conversations;

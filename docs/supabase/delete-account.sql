-- Delete my account (Revision Hub's dashboard): run this once in Supabase › SQL Editor › New query › Run.
-- It lets a logged-in person delete their own account, and only their own: auth.uid() is the user of the token the page
-- sends, so no secret key is needed anywhere. The page calls it as POST <project>/rest/v1/rpc/delete_my_account with the
-- publishable key and the person's access token, after it has deleted their saved progress (/api/progress).
-- Deleting the row in auth.users also removes the account's identities (e-mail, Google) and sessions. The account is
-- shared with Nexus: it is gone there too.
create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

-- only logged-in people may call it (a call without a user token would match no one anyway)
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

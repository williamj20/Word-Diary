begin;

-- Server actions now use direct SQL for follow requests and visibility changes,
-- including accepting pending requests when a profile becomes public. The app
-- has no callers for these RPCs. Apply after all running versions use direct SQL.
drop function public.request_profile_follow(uuid);
drop function public.accept_profile_follow(uuid);
drop function public.set_profile_public(boolean);

commit;

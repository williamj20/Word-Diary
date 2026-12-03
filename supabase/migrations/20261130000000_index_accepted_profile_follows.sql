begin;

create index idx_profile_follows_accepted_followers
  on public.profile_follows (followed_id, accepted_at desc, follower_id desc)
  where status = 'accepted';

create index idx_profile_follows_accepted_following
  on public.profile_follows (follower_id, accepted_at desc, followed_id desc)
  where status = 'accepted';

commit;

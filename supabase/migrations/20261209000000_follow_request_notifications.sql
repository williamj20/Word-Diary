begin;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  notification_type text not null,
  actor_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  decided_at timestamptz,
  constraint follow_request_payload check (
    notification_type <> 'follow_request' or (
      actor_id is not null and actor_id <> recipient_id
      and (payload ->> 'outcome' in ('pending', 'accepted', 'declined')) is true
    )
  )
);

create index notifications_pending_inbox_idx
  on public.notifications (recipient_id, created_at desc, id desc)
  where notification_type = 'follow_request' and payload ->> 'outcome' = 'pending';
create index notifications_decided_inbox_idx
  on public.notifications (recipient_id, (coalesce(decided_at, created_at)) desc, id desc)
  where notification_type = 'follow_request' and payload ->> 'outcome' <> 'pending';
create index notifications_unread_idx
  on public.notifications (recipient_id) where read_at is null;
create unique index notifications_pending_follow_idx
  on public.notifications (recipient_id, actor_id)
  where notification_type = 'follow_request' and payload ->> 'outcome' = 'pending';

alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;
revoke delete on public.profile_follows from authenticated;
drop policy "profile follow participants can delete" on public.profile_follows;

-- Manual decisions and automatic acceptances use the time of the outcome change.
create function public.stamp_follow_notification_decision()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.decided_at := statement_timestamp();
  return new;
end;
$$;

revoke all on function public.stamp_follow_notification_decision() from public, anon, authenticated;
create trigger stamp_follow_notification_decision
before update of payload on public.notifications
for each row when (
  old.notification_type = 'follow_request' and old.payload ->> 'outcome' = 'pending'
  and new.payload ->> 'outcome' in ('accepted', 'declined')
)
execute function public.stamp_follow_notification_decision();

-- Install without replaying existing follows. A new request owns a new inbox ID.
create function public.sync_follow_request_notification()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'pending' then
      insert into public.notifications
        (recipient_id, actor_id, notification_type, created_at, payload)
      values (new.followed_id, new.follower_id, 'follow_request',
        new.created_at, '{"outcome":"pending"}');
    end if;
  elsif tg_op = 'UPDATE' then
    if old.status = 'pending' and new.status = 'accepted' then
      update public.notifications
      set payload = payload || '{"outcome":"accepted"}'::jsonb
      where recipient_id = new.followed_id and actor_id = new.follower_id
        and notification_type = 'follow_request' and payload ->> 'outcome' = 'pending';
    end if;
  elsif old.status = 'pending' then
    delete from public.notifications
    where recipient_id = old.followed_id and actor_id = old.follower_id
      and notification_type = 'follow_request' and payload ->> 'outcome' = 'pending';
  end if;
  return null;
end;
$$;

revoke all on function public.sync_follow_request_notification() from public, anon, authenticated;
create trigger sync_follow_request_notification
after insert or update of status or delete on public.profile_follows
for each row execute function public.sync_follow_request_notification();

commit;

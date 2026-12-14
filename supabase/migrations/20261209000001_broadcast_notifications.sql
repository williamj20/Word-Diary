begin;

create policy "recipients receive their own notification signals"
on realtime.messages for select to authenticated
using (
  extension = 'broadcast'
  and topic = (select realtime.topic())
  and topic = 'notifications:' || (select auth.uid())::text
);

create function public.broadcast_notification_change()
returns trigger language plpgsql set search_path = '' as $$
declare
  recipient uuid := case when tg_op = 'DELETE' then old.recipient_id else new.recipient_id end;
  notified_recipients uuid[] := coalesce(
    nullif(current_setting('word_diary.notified_recipients', true), ''), '{}'
  )::uuid[];
begin
  -- One signal lets the recipient fetch all changes committed by this transaction.
  if recipient = any(notified_recipients) then
    return null;
  end if;

  perform realtime.send('{}'::jsonb, 'notifications_changed', 'notifications:' || recipient::text, true);
  perform set_config('word_diary.notified_recipients', array_append(notified_recipients, recipient)::text, true);
  return null;
end;
$$;

revoke all on function public.broadcast_notification_change() from public, anon, authenticated;
create trigger broadcast_notification_change after insert or update or delete
on public.notifications for each row execute function public.broadcast_notification_change();

commit;

'use client';

import { useEffect } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import type { NotificationFeed } from '@/lib/notification-feed';

const NotificationSubscription = ({ feed }: { feed: NotificationFeed }) => {
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
    const { auth } = createBrowserClient(url, key, {
      auth: { detectSessionInUrl: false },
    });

    // After an account switch, tabs that reused the old socket missed the new
    // account's broadcasts. Open a fresh socket using the current session.
    const { realtime } = createClient(url, key, {
      accessToken: async () =>
        (await auth.getSession()).data.session?.access_token ?? null,
    });
    let cancelled = false;
    void realtime.setAuth().then(() => {
      if (cancelled) {
        return;
      }
      realtime
        .channel(`notifications:${feed.recipientId}`, {
          config: { private: true },
        })
        .on('broadcast', { event: 'notifications_changed' }, feed.refresh)
        .subscribe(status => {
          if (status === 'SUBSCRIBED') {
            void feed.refresh();
          }
        });
    });

    return () => {
      cancelled = true;
      void realtime.removeAllChannels();
    };
  }, [feed]);

  return null;
};

export default NotificationSubscription;

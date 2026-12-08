import { requireSignedInProfile } from '@/lib/auth';
import { ChevronRight, Settings } from 'lucide-react';
import Link from 'next/link';

const SettingsPage = async () => {
  await requireSignedInProfile('/settings');

  return (
    <main className="mx-auto w-full min-w-min max-w-3xl">
      <section className="profile-panel">
        <div className="profile-panel-header flex items-center gap-3 px-5 py-5 sm:px-8 sm:py-6">
          <div className="profile-panel-icon">
            <Settings className="size-5" />
          </div>
          <h2 className="text-2xl font-semibold sm:text-3xl">Settings</h2>
        </div>
        <Link
          href="/settings/profile"
          className="flex items-center justify-between gap-4 rounded-b-[2rem] px-5 py-5 transition-colors duration-100 hover:bg-[var(--paper-soft)] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[var(--sage-dark)] active:bg-[var(--paper)] active:duration-0 sm:px-8 sm:py-6"
        >
          <div>
            <h3 className="text-lg font-semibold sm:text-xl">Edit profile</h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)] sm:text-base">
              Change your display name, username, and profile privacy.
            </p>
          </div>
          <ChevronRight className="size-5 shrink-0 text-[var(--sage-dark)]" />
        </Link>
      </section>
    </main>
  );
};

export default SettingsPage;

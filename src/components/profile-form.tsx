'use client';

import clsx from 'clsx';
import { LogOut, Pencil, Save, UserRound, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useActionState } from 'react';

import { logout } from '@/lib/actions/auth';
import {
  createCurrentProfile,
  updateCurrentProfile,
} from '@/lib/actions/profile';
import type { ProfileFormState } from '@/lib/profile';
import type { Profile } from '@/types/profile';

const FieldErrors = ({ errors }: { errors?: string[] }) => {
  if (!errors) {
    return null;
  }

  return (
    <ul className="error-message mt-2 list-inside list-disc">
      {errors.map(error => (
        <li key={error}>{error}</li>
      ))}
    </ul>
  );
};

const ProfileForm = ({ profile }: { profile?: Profile }) => {
  const router = useRouter();
  const isCreating = !profile;
  const initialState: ProfileFormState = {
    fields: {
      displayName: profile?.displayName ?? '',
      username: profile?.username ?? '',
      isPrivate: profile?.isPublic === false,
    },
  };
  const [state, action, isPending] = useActionState(
    isCreating ? createCurrentProfile : updateCurrentProfile,
    initialState
  );

  return (
    <section className="profile-panel">
      <div className="profile-panel-header px-5 py-5 sm:px-8 sm:py-6">
        <div className="flex items-center gap-3">
          <div className="profile-panel-icon">
            {isCreating ? (
              <UserRound className="h-5 w-5" />
            ) : (
              <Pencil className="h-5 w-5" />
            )}
          </div>
          <div>
            <h2
              className={clsx(
                'font-semibold text-[var(--ink)]',
                isCreating ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl'
              )}
            >
              {isCreating ? 'Create your profile' : 'Edit your profile'}
            </h2>
          </div>
        </div>
      </div>

      <form action={action} className="p-5 sm:p-8">
        {isCreating && (
          <p className="mb-6 text-sm text-[var(--ink-muted)] sm:text-base">
            Choose a name and username to make your diary your own.
          </p>
        )}
        <div className="flex flex-col gap-5">
          <div>
            <label className="form-input-label" htmlFor="username">
              Username
            </label>
            <input
              className="form-input"
              id="username"
              name="username"
              type="text"
              required
              minLength={3}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={30}
              defaultValue={state.fields.username}
              readOnly={isPending}
            />
            <p className="mt-2 text-xs text-[var(--ink-muted)] sm:text-sm">
              Use 3–30 letters, numbers, or underscores. Spaces are not allowed.
            </p>
            <FieldErrors errors={state.errors?.username} />
          </div>

          <div>
            <label className="form-input-label" htmlFor="displayName">
              Display Name
            </label>
            <input
              className="form-input"
              id="displayName"
              name="displayName"
              type="text"
              required
              autoComplete="nickname"
              maxLength={80}
              defaultValue={state.fields.displayName}
              readOnly={isPending}
            />
            <p className="mt-2 text-xs text-[var(--ink-muted)] sm:text-sm">
              The name shown at the top of your profile.
            </p>
            <FieldErrors errors={state.errors?.displayName} />
          </div>

          {!isCreating && (
            <div className="border-t border-[var(--paper-muted)] pt-3">
              <label
                className="flex min-h-11 cursor-pointer items-center justify-between gap-4"
                htmlFor="isPrivate"
              >
                <span className="font-semibold">Private profile</span>
                <input
                  id="isPrivate"
                  name="isPrivate"
                  type="checkbox"
                  role="switch"
                  aria-describedby="privacy-description"
                  className="peer sr-only"
                  defaultChecked={state.fields.isPrivate}
                  disabled={isPending}
                />
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-[var(--ink-muted)] bg-[var(--paper)] p-0.5 transition-colors duration-100 after:size-4 after:rounded-full after:bg-[var(--ink-muted)] peer-checked:justify-end peer-checked:border-[var(--sage-dark)] peer-checked:bg-[var(--sage-dark)] peer-checked:after:bg-[var(--paper-card)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-[var(--sage-dark)] peer-disabled:opacity-60"
                />
              </label>
              <p
                id="privacy-description"
                className="text-sm text-[var(--ink-muted)]"
              >
                Only you and accepted followers can read your private diary and
                open your connection lists. Existing followers keep access.
                Switching back to public accepts all pending requests.
              </p>
            </div>
          )}

          {state.message && (
            <p className="error-message rounded-2xl border border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3">
              {state.message}
            </p>
          )}

          <div className="mt-3 flex flex-row-reverse items-center gap-3">
            <button
              type="submit"
              disabled={isPending}
              className="action-button action-button-primary"
            >
              <Save />
              {isPending ? 'Saving…' : isCreating ? 'Create profile' : 'Save'}
            </button>
            {isCreating ? (
              <button
                type="submit"
                formAction={logout}
                formNoValidate
                disabled={isPending}
                className="action-button action-button-secondary"
              >
                <LogOut />
                Sign out
              </button>
            ) : (
              <button
                type="button"
                disabled={isPending}
                onClick={() => router.replace('/settings')}
                className="action-button action-button-secondary"
              >
                <X />
                Cancel
              </button>
            )}
          </div>
        </div>
      </form>
    </section>
  );
};

export default ProfileForm;

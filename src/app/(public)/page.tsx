import { requireProfileIsCreatedIfLoggedIn } from '@/lib/auth';
import { BookMarked, Search } from 'lucide-react';
import Link from 'next/link';

const featureCards = [
  {
    icon: Search,
    eyebrow: 'Discover',
    title: 'Look up words in the moment',
    description:
      'Search unfamiliar words as you read, then keep the ones worth remembering.',
  },
  {
    icon: BookMarked,
    eyebrow: 'Collect',
    title: 'Build a vocabulary diary',
    description:
      'Save definitions into your own growing diary instead of looking them up and forgetting afterwards.',
  },
];

const LandingPage = async () => {
  const profile = await requireProfileIsCreatedIfLoggedIn();
  const primaryHref = profile ? '/diary' : '/signup';
  const primaryLabel = profile ? 'Go To Your Diary' : 'Start Your Diary';

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-7 px-0 sm:gap-10 sm:px-4 lg:gap-14 lg:px-8">
      <section className="rounded-[2rem] border border-[var(--paper-muted)] bg-[var(--paper-card)] px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col items-center gap-4 text-center sm:gap-6">
          <p className="text-[0.625rem] font-bold uppercase text-[var(--ink-muted)] sm:text-xs">
            A Vocabulary Journal For Curious Readers
          </p>
          <h2 className="text-4xl text-[var(--ink)] sm:text-[2.6rem] lg:text-[2.85rem]">
            Keep the words you want to remember.
          </h2>
          <p className="max-w-[60ch] text-base text-[var(--ink-muted)] sm:text-lg">
            Look up unfamiliar words, collect the ones worth remembering, and
            revisit them with flashcards. Definitions from{' '}
            <a
              href="https://www.merriam-webster.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold hover:underline active:underline"
            >
              Merriam-Webster
            </a>
            .
          </p>
          <div className="flex items-center gap-3">
            <Link
              href={primaryHref}
              className="action-button action-button-primary text-base sm:px-7 sm:py-3 sm:text-lg"
            >
              {primaryLabel}
            </Link>
            {!profile && (
              <Link
                href="/login"
                className="action-button action-button-secondary text-base sm:px-7 sm:py-3 sm:text-lg"
              >
                Log In
              </Link>
            )}
          </div>
          {!profile && (
            <Link
              href="/profiles"
              className="auth-switch-link text-sm sm:text-base"
            >
              Find profiles
            </Link>
          )}
        </div>
      </section>

      <section className="grid gap-4 sm:gap-5 lg:grid-cols-2">
        {featureCards.map(({ icon: Icon, eyebrow, title, description }) => (
          <div
            key={title}
            className="flex flex-col gap-3 rounded-[2rem] border border-[var(--paper-muted)] bg-[var(--paper-card)] p-4 sm:p-6"
          >
            <div className="inline-flex w-fit rounded-2xl border border-[var(--sage)] bg-[var(--sage-soft)] p-2.5 text-[var(--sage-dark)] sm:p-3">
              <Icon className="h-5 w-5" />
            </div>
            <p className="text-[0.625rem] font-bold uppercase text-[var(--ink-muted)] sm:text-xs">
              {eyebrow}
            </p>
            <h3 className="text-xl font-semibold text-[var(--ink)] sm:text-2xl">
              {title}
            </h3>
            <p className="text-sm text-[var(--ink-muted)] sm:text-base">
              {description}
            </p>
          </div>
        ))}
      </section>
    </main>
  );
};

export default LandingPage;

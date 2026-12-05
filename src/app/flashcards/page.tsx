import FlashcardDeck from '@/app/flashcards/components/flashcard-deck';
import { getFlashcardDeck } from '@/lib/data';
import type { WordDefinition } from '@/types/word';
import { requireSignedInProfile } from '@/lib/auth';
import Link from 'next/link';

const shuffleWords = (words: WordDefinition[]) => {
  const shuffled = [...words];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [
      shuffled[randomIndex],
      shuffled[index],
    ];
  }
  return shuffled;
};

const FlashcardsPage = async () => {
  await requireSignedInProfile('/flashcards');
  const words = await getFlashcardDeck();

  if (words.length === 0) {
    return (
      <main className="mx-auto w-full max-w-3xl">
        <section className="rounded-[2rem] border border-[var(--paper-muted)] bg-[var(--paper-card)] px-5 py-8 text-center sm:py-10">
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-4">
            <h2 className="text-2xl font-semibold text-[var(--ink)] sm:text-3xl">
              Add words to start studying.
            </h2>
            <p className="max-w-xl text-sm text-[var(--ink-muted)] sm:text-base">
              Your saved words become a shuffled deck here. Add a few words to
              your diary, then come back for a focused review session.
            </p>
            <Link href="/diary" className="action-button action-button-primary">
              Go To Diary
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-[calc(100svh-8.5rem)] min-w-min items-center">
      <FlashcardDeck words={shuffleWords(words)} />
    </main>
  );
};

export default FlashcardsPage;

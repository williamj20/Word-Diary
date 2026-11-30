import FlashcardsError from '@/app/flashcards/error';
import AppHeader from '@/components/app-header';
import { RouteLayoutBoundary } from '@/components/route-error';

const FlashcardsLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <RouteLayoutBoundary fallback={FlashcardsError}>
      <AppHeader showNavigation />
      {children}
    </RouteLayoutBoundary>
  );
};

export default FlashcardsLayout;

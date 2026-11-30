import DiaryError from '@/app/diary/error';
import AppHeader from '@/components/app-header';
import { RouteLayoutBoundary } from '@/components/route-error';

const DiaryLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <RouteLayoutBoundary fallback={DiaryError}>
      <AppHeader showNavigation />
      {children}
    </RouteLayoutBoundary>
  );
};

export default DiaryLayout;

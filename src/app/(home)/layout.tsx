import PublicError from '@/app/(public)/error';
import AppHeader from '@/components/app-header';
import { RouteLayoutBoundary } from '@/components/route-error';

const HomeLayout = ({ children }: { children: React.ReactNode }) => (
  <RouteLayoutBoundary fallback={PublicError}>
    <AppHeader showNavigation />
    {children}
  </RouteLayoutBoundary>
);

export default HomeLayout;

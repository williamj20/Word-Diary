import PublicError from '@/app/(public)/error';
import AppHeader from '@/components/app-header';
import { RouteLayoutBoundary } from '@/components/route-error';
import { requireProfileIsCreatedIfLoggedIn } from '@/lib/auth';

const PublicContent = async ({ children }: { children: React.ReactNode }) => {
  const profile = await requireProfileIsCreatedIfLoggedIn();

  return (
    <>
      <AppHeader showNavigation={Boolean(profile)} />
      {children}
    </>
  );
};

const PublicLayout = ({ children }: { children: React.ReactNode }) => (
  <RouteLayoutBoundary fallback={PublicError}>
    <PublicContent>{children}</PublicContent>
  </RouteLayoutBoundary>
);

export default PublicLayout;

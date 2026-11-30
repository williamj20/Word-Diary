import ProfileError from '@/app/profile/error';
import AppHeader from '@/components/app-header';
import { RouteLayoutBoundary } from '@/components/route-error';

const ProfileLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <RouteLayoutBoundary fallback={ProfileError}>
      <AppHeader showNavigation />
      {children}
    </RouteLayoutBoundary>
  );
};

export default ProfileLayout;

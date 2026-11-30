import ProfilesError from '@/app/profiles/error';
import AppHeader from '@/components/app-header';
import { RouteLayoutBoundary } from '@/components/route-error';

const ProfilesLayout = ({ children }: { children: React.ReactNode }) => (
  <RouteLayoutBoundary fallback={ProfilesError}>
    <AppHeader showNavigation />
    {children}
  </RouteLayoutBoundary>
);

export default ProfilesLayout;

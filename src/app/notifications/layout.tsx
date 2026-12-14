import NotificationsError from '@/app/notifications/error';
import AppHeader from '@/components/app-header';
import { RouteLayoutBoundary } from '@/components/route-error';

const NotificationsLayout = ({ children }: { children: React.ReactNode }) => (
  <RouteLayoutBoundary fallback={NotificationsError}>
    <AppHeader showNavigation />
    {children}
  </RouteLayoutBoundary>
);

export default NotificationsLayout;

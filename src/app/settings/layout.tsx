import SettingsError from '@/app/settings/error';
import AppHeader from '@/components/app-header';
import { RouteLayoutBoundary } from '@/components/route-error';

const SettingsLayout = ({ children }: { children: React.ReactNode }) => (
  <RouteLayoutBoundary fallback={SettingsError}>
    <AppHeader showNavigation />
    {children}
  </RouteLayoutBoundary>
);

export default SettingsLayout;

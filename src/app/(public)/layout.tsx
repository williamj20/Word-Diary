import AppHeader from '@/components/app-header';

const PublicLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    <AppHeader />
    {children}
  </>
);

export default PublicLayout;

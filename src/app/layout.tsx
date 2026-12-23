import type { Metadata } from 'next';
import { Literata } from 'next/font/google';
import { NotificationProvider } from '@/components/notification-provider';
import { getCurrentUser } from '@/lib/session';
import './globals.css';

export const metadata: Metadata = {
  title: 'Word Diary',
  description: 'A place to keep track of new words.',
};

const literata = Literata({
  variable: '--font-body',
  subsets: ['latin'],
});

const RootLayout = async ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  const { user } = await getCurrentUser();
  return (
    <html lang="en">
      <body className={`${literata.variable} antialiased`}>
        <div
          data-root-scroller
          className="scrollbar-none min-h-dvh overflow-x-auto"
        >
          <div className="mx-auto w-fit min-w-[max(100%,var(--app-min-width))] px-3">
            {user ? (
              <NotificationProvider key={user.id} recipientId={user.id}>
                {children}
              </NotificationProvider>
            ) : (
              children
            )}
          </div>
        </div>
      </body>
    </html>
  );
};

export default RootLayout;

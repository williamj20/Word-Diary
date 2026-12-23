import { Bell } from 'lucide-react';
import NotificationInbox from '@/app/notifications/components/notification-inbox';
import { requireSignedInProfile } from '@/lib/auth';

const NotificationsPage = async () => {
  const profile = await requireSignedInProfile('/notifications');
  return (
    <main data-notification-inbox className="mx-auto mb-8 w-full max-w-3xl">
      <div className="profile-panel min-w-0 overflow-clip">
        <div className="profile-panel-header flex items-center gap-3 px-5 py-5 sm:px-8 sm:py-6">
          <div className="profile-panel-icon">
            <Bell className="size-5" />
          </div>
          <h2 className="text-2xl font-semibold sm:text-3xl">Notifications</h2>
        </div>
        <NotificationInbox key={profile.id} recipientId={profile.id} />
      </div>
    </main>
  );
};

export default NotificationsPage;

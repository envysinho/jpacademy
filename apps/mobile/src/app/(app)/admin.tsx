import { PortalGuard } from '@/features/auth/components/PortalGuard';
import { useAuthSession } from '@/features/auth/AuthSession';
import { AdminPortalScreen } from '@/features/admin/screens/AdminPortalScreen';

export default function AdminPortalRoute() {
  const { signOut } = useAuthSession();
  return (
    <PortalGuard role="ADMIN">
      <AdminPortalScreen onSignOut={() => void signOut()} />
    </PortalGuard>
  );
}

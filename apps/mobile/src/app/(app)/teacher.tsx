import { PortalGuard } from '@/features/auth/components/PortalGuard';
import { useAuthSession } from '@/features/auth/AuthSession';
import { TeacherPortalScreen } from '@/features/teacher/screens/TeacherPortalScreen';

export default function TeacherPortalRoute() {
  const { signOut } = useAuthSession();
  return (
    <PortalGuard role="TEACHER">
      <TeacherPortalScreen onSignOut={() => void signOut()} />
    </PortalGuard>
  );
}

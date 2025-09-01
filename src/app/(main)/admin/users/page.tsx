import UserManagement from '@/components/admin/user-management';
import { users } from '@/lib/auth';

export default function UserManagementPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">User Management</h1>
        <p className="text-muted-foreground">Manage waitstaff and cashier accounts.</p>
      </div>
      <UserManagement initialUsers={users} />
    </div>
  );
}

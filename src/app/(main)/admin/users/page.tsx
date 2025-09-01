import UserManagement from '@/components/admin/user-management';

export default function UserManagementPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">User Management</h1>
        <p className="text-muted-foreground">Manage waitstaff, cashier, and stock keeper accounts.</p>
      </div>
      <UserManagement />
    </div>
  );
}

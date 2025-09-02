
import AdminDashboard from '@/components/admin/admin-dashboard';

export default function AdminDashboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Admin Dashboard</h1>
        <p className="text-muted-foreground">Welcome! Here's an overview of your restaurant's performance.</p>
      </div>
      <AdminDashboard />
    </div>
  );
}

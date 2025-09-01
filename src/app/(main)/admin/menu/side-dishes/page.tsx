
import SideDishManager from '@/components/admin/side-dish-manager';

export default function SideDishPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Side Dish Management</h1>
        <p className="text-muted-foreground">Manage all available side dishes for steak menus.</p>
      </div>
      <SideDishManager />
    </div>
  );
}

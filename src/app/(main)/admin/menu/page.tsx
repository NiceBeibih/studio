import MenuManager from '@/components/admin/menu-manager';
import { menuItems } from '@/lib/data';

export default function MenuManagementPage() {
  return (
    <div className="space-y-8">
       <div>
        <h1 className="text-3xl font-bold font-headline">Menu Management</h1>
        <p className="text-muted-foreground">Add, edit, or remove menu items and set special discounts.</p>
      </div>
      <MenuManager initialItems={menuItems} />
    </div>
  );
}

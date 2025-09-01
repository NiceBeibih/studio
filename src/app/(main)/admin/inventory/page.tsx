import InventoryTracker from '@/components/admin/inventory-tracker';
import { inventoryItems } from '@/lib/data';

export default function InventoryPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Inventory Management</h1>
        <p className="text-muted-foreground">Track stock levels and get real-time updates powered by AI.</p>
      </div>
      <InventoryTracker initialInventory={inventoryItems} />
    </div>
  );
}

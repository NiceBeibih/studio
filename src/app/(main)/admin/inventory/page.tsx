import InventoryManager from '@/components/admin/inventory-manager';

export default function InventoryPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Inventory Management</h1>
        <p className="text-muted-foreground">Manage all stock items across different categories.</p>
      </div>
      <InventoryManager />
    </div>
  );
}

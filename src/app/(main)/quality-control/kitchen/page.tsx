import KitchenAvailabilityManager from '@/components/quality-control/kitchen-availability-manager';

export default function KitchenAvailabilityPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Kitchen Menu Availability</h1>
        <p className="text-muted-foreground">Manage which menu items are available or sold out.</p>
      </div>
      <KitchenAvailabilityManager />
    </div>
  );
}

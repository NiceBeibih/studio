
import KitchenAvailabilityManager from '@/components/quality-control/kitchen-availability-manager';

export default function KitchenAvailabilityPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Pusat Ketersediaan Menu</h1>
        <p className="text-muted-foreground">Kelola item menu mana yang tersedia atau habis untuk hari ini.</p>
      </div>
      <KitchenAvailabilityManager />
    </div>
  );
}

    
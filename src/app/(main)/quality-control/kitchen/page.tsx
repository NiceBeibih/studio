import KitchenAvailabilityManager from '@/components/quality-control/kitchen-availability-manager';

export default function KitchenAvailabilityPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Pesanan Dapur Aktif</h1>
        <p className="text-muted-foreground">Kelola item menu mana yang tersedia atau habis.</p>
      </div>
      <KitchenAvailabilityManager />
    </div>
  );
}

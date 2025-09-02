
import ActiveOrdersList from '@/components/quality-control/active-orders-list';

export default function KitchenActiveOrdersPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Pesanan Aktif</h1>
        <p className="text-muted-foreground">Proses pesanan yang masuk dan tandai item saat selesai.</p>
      </div>
      <ActiveOrdersList />
    </div>
  );
}

    
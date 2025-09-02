
import CompletedOrdersList from '@/components/quality-control/completed-orders-list';

export default function CompletedOrdersPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Pesanan Selesai Dibuat</h1>
        <p className="text-muted-foreground">Daftar pesanan yang telah diselesaikan oleh dapur hari ini.</p>
      </div>
      <CompletedOrdersList />
    </div>
  );
}

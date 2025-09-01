import ReservationManager from "@/components/cashier/reservation-manager";

export default function CashierReservationsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Manajemen Reservasi</h1>
        <p className="text-muted-foreground">Buat atau kelola jadwal reservasi pelanggan.</p>
      </div>
      <ReservationManager />
    </div>
  );
}

import ReservationList from "@/components/waitstaff/reservation-list";

export default function WaitstaffReservationsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Daftar Reservasi</h1>
        <p className="text-muted-foreground">Lihat reservasi yang akan datang dan tetapkan ke meja.</p>
      </div>
      <ReservationList />
    </div>
  );
}


import PerformanceDashboard from "@/components/waitstaff/performance-dashboard";

export default function WaitstaffPerformancePage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Pencapaian Penjualan</h1>
        <p className="text-muted-foreground">Analisis performa penjualan Anda.</p>
      </div>
      <PerformanceDashboard />
    </div>
  )
}

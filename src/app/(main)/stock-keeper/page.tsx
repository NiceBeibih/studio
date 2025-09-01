import StockKeeperStation from "@/components/stock-keeper/stock-keeper-station";

export default function StockKeeperPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Stock Management</h1>
        <p className="text-muted-foreground">Record incoming, outgoing, expired, and wasted stock.</p>
      </div>
      <StockKeeperStation />
    </div>
  )
}

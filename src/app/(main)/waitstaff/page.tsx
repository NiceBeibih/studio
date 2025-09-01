import OrderStation from "@/components/waitstaff/order-station";
import { menuItems, orders } from "@/lib/data";

export default function WaitstaffPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Order Station</h1>
        <p className="text-muted-foreground">Manage tables and take customer orders efficiently.</p>
      </div>
      <OrderStation initialOrders={orders} menuItems={menuItems} />
    </div>
  )
}

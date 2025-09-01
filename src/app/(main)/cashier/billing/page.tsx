import BillingStation from "@/components/cashier/billing-station";
import { orders as initialOrders, menuItems } from '@/lib/data';

export default function BillingPage() {
    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold font-headline">Billing Station</h1>
                <p className="text-muted-foreground">View open orders, print bills, and process payments.</p>
            </div>
            <BillingStation initialOrders={initialOrders} menuItems={menuItems} />
        </div>
    )
}

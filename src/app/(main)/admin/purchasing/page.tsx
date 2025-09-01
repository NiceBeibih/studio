import PurchaseRequestManager from '@/components/admin/purchase-request-manager';

export default function PurchasingPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Purchase Requests</h1>
        <p className="text-muted-foreground">Review and approve purchase requests from all departments.</p>
      </div>
      <PurchaseRequestManager />
    </div>
  );
}

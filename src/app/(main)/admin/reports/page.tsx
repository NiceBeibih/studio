import AdminReport from "@/components/admin/admin-report";

export default function ReportsPage() {
    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold font-headline">Sales Reports</h1>
                <p className="text-muted-foreground">View daily sales reports submitted by cashiers.</p>
            </div>
            <AdminReport />
        </div>
    )
}

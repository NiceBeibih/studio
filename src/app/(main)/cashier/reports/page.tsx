import DailyReport from '@/components/cashier/daily-report';

export default function ReportsPage() {
    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold font-headline">Daily Sales Report</h1>
                <p className="text-muted-foreground">An overview of today's sales performance.</p>
            </div>
            <DailyReport />
        </div>
    )
}

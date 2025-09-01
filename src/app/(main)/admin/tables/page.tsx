import TableManager from '@/components/admin/table-manager';
import { tables } from '@/lib/data';

export default function TableManagementPage() {
  return (
    <div className="space-y-8">
       <div>
        <h1 className="text-3xl font-bold font-headline">Table Management</h1>
        <p className="text-muted-foreground">Add, edit, or remove tables in your restaurant.</p>
      </div>
      <TableManager initialTables={tables} />
    </div>
  );
}

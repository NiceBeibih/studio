
import MenuManager from '@/components/admin/menu-manager';
import { Button } from '@/components/ui/button';
import { Utensils } from 'lucide-react';
import Link from 'next/link';

export default function MenuManagementPage() {
  return (
    <div className="space-y-8">
       <div className='flex justify-between items-center'>
        <div>
            <h1 className="text-3xl font-bold font-headline">Menu Management</h1>
            <p className="text-muted-foreground">Add, edit, or remove menu items and set special discounts.</p>
        </div>
        <Button asChild size="sm">
            <Link href="/admin/menu/side-dishes">
                <Utensils className="h-4 w-4 md:mr-2" />
                <span className="md:hidden">Side Dish</span>
                <span className="hidden md:inline">Manage Side Dishes</span>
            </Link>
        </Button>
      </div>
      <MenuManager />
    </div>
  );
}

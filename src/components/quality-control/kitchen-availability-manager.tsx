
"use client";

import { useState, useEffect } from "react";
import { dataManager, type Order, type MenuItem, type OrderItem, KitchenStatus } from "@/lib/data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Badge } from "../ui/badge";

const kitchenStatusVariant: Record<KitchenStatus, 'default' | 'secondary' | 'destructive'> = {
    pending: 'secondary',
    'in-progress': 'default',
    ready: 'default'
};

const kitchenStatusText: Record<KitchenStatus, string> = {
    pending: 'Menunggu',
    'in-progress': 'Sedang Disiapkan',
    ready: 'Siap'
}

export default function KitchenAvailabilityManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const fetchAndSetData = () => {
        setOrders([...dataManager.orders.filter(o => o.status === 'open').sort((a, b) => {
            if (!a.updatedAt) return 1;
            if (!b.updatedAt) return -1;
            return b.updatedAt.getTime() - a.updatedAt.getTime();
        })]);
        setMenuItems([...dataManager.menuItems]);
    };
    fetchAndSetData();
    const interval = setInterval(fetchAndSetData, 1000);
    return () => clearInterval(interval);
  }, []);


  const handleItemStatusChange = (orderId: string, orderItemId: string, checked: boolean) => {
    const newStatus = checked ? 'completed' : 'pending';
    
    const order = dataManager.orders.find(o => o.id === orderId);
    if (!order) return;
    
    const updatedItems = order.items.map(item => 
        item.id === orderItemId ? { ...item, status: newStatus } : item
    );

    const allCompleted = updatedItems.every(item => item.status === 'completed');
    const anyCompleted = updatedItems.some(item => item.status === 'completed');

    let kitchenStatus: KitchenStatus = 'pending';
    if (allCompleted) {
        kitchenStatus = 'ready';
    } else if (anyCompleted) {
        kitchenStatus = 'in-progress';
    }

    order.items = updatedItems;
    order.kitchenStatus = kitchenStatus;

    // This is a direct mutation, in a real app this would be an API call.
    // The component will re-render due to the polling interval.
    
    const updatedItem = updatedItems.find(i => i.id === orderItemId);
    const menuItem = menuItems.find(m => m.id === updatedItem?.menuItemId);
    
    toast({
        title: "Status Item Diperbarui",
        description: `${menuItem?.name} untuk Meja ${order.table} ditandai sebagai ${newStatus === 'completed' ? 'selesai' : 'menunggu'}.`
    });
  };

  return (
    <div className="space-y-6">
      <Card>
          <CardHeader>
            <CardTitle>Daftar Pesanan Dapur</CardTitle>
            <CardDescription>
              Pesanan aktif yang perlu disiapkan. Tandai setiap item setelah selesai.
            </CardDescription>
          </CardHeader>
      </Card>
      {orders.length > 0 ? (
        <Accordion type="multiple" className="space-y-4">
            {orders.map(order => (
                <AccordionItem key={order.id} value={order.id} className="bg-card border rounded-lg px-4">
                    <AccordionTrigger className="hover:no-underline">
                        <div className="flex justify-between items-center w-full pr-4">
                            <div>
                                <h3 className="font-bold text-lg">{order.table}</h3>
                                <p className="text-sm text-muted-foreground">{order.customer.name}</p>
                            </div>
                            <Badge variant={kitchenStatusVariant[order.kitchenStatus]} className={cn(order.kitchenStatus === 'ready' && "bg-green-600")}>
                                {kitchenStatusText[order.kitchenStatus]}
                            </Badge>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent>
                        <div className="space-y-3 pt-2">
                        {order.items.map(item => {
                            const menuItem = menuItems.find(m => m.id === item.menuItemId);
                            return (
                                <div key={item.id} className="flex items-center space-x-3 p-3 rounded-md bg-secondary/50">
                                    <Checkbox 
                                        id={`${order.id}-${item.id}`}
                                        checked={item.status === 'completed'}
                                        onCheckedChange={(checked) => handleItemStatusChange(order.id, item.id, !!checked)}
                                    />
                                    <div className="flex-1">
                                        <label htmlFor={`${order.id}-${item.id}`} className="font-medium">
                                            {menuItem?.name} <span className="text-muted-foreground font-normal">x{item.quantity}</span>
                                        </label>
                                        {(item.cookingLevel || item.sideDishes?.length || item.notes) && (
                                            <div className="text-xs text-muted-foreground pl-2 mt-1 space-y-0.5">
                                                {item.cookingLevel && <p>Tingkat Kematangan: {item.cookingLevel}</p>}
                                                {item.sideDishes && item.sideDishes.length > 0 && <p>Lauk: {item.sideDishes.join(', ')}</p>}
                                                {item.notes && <p>Catatan: {item.notes}</p>}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                        {order.notes && (
                            <div className="mt-4 p-3 bg-secondary rounded-md">
                                <h4 className="font-semibold">Catatan Pesanan</h4>
                                <p className="text-sm text-muted-foreground">{order.notes}</p>
                            </div>
                        )}
                        </div>
                    </AccordionContent>
                </AccordionItem>
            ))}
        </Accordion>
      ) : (
        <Card>
            <CardContent className="pt-6">
                <p className="text-center text-muted-foreground">Tidak ada pesanan aktif di dapur.</p>
            </CardContent>
        </Card>
      )}
    </div>
  );
}

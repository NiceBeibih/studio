
"use client";

import { useState, useEffect } from "react";
import { dataManager, type Order, type MenuItem, type KitchenStatus } from "@/lib/data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';
import { MessageSquare } from "lucide-react";

export default function ActiveOrdersList() {
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const fetchAndSetData = () => {
        const allActiveOrders = dataManager.orders
            .filter(o => o.status === 'open' && o.kitchenStatus !== 'ready')
            .sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0));

        setActiveOrders(allActiveOrders);
        setMenuItems([...dataManager.menuItems]);
    };

    fetchAndSetData();
    const interval = setInterval(fetchAndSetData, 1000);
    return () => clearInterval(interval);
  }, []);

  const getKitchenStatus = (order: Order): KitchenStatus => {
    const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
    const completedItems = order.items.reduce((sum, item) => sum + item.completedQuantity, 0);

    if (completedItems === 0) return 'pending';
    if (completedItems === totalItems) return 'ready';
    return 'in-progress';
  }

  const handleItemCompletionToggle = (orderId: string, itemId: string, itemIndex: number, isChecked: boolean) => {
      const order = dataManager.orders.find(o => o.id === orderId);
      if (!order) return;

      const orderItem = order.items.find(i => i.id === itemId);
      if (!orderItem) return;

      const newCompletedQuantities = [...orderItem.completedQuantities];
      if(isChecked) {
        newCompletedQuantities[itemIndex] = 1;
      } else {
        newCompletedQuantities[itemIndex] = 0;
      }
      orderItem.completedQuantities = newCompletedQuantities;
      orderItem.completedQuantity = newCompletedQuantities.reduce((a,b) => a + b, 0);
      
      const oldStatus = order.kitchenStatus;
      const newStatus = getKitchenStatus(order);
      order.kitchenStatus = newStatus;
      order.updatedAt = new Date();

      if (newStatus === 'ready' && oldStatus !== 'ready') {
          toast({
              title: "Pesanan Selesai",
              description: `Semua item untuk meja ${order.table} telah selesai disiapkan.`,
          });
      }

      setActiveOrders([...dataManager.orders.filter(o => o.status === 'open' && o.kitchenStatus !== 'ready')]);
  }


  const OrderCard = ({ order }: { order: Order }) => (
    <Card className={cn("flex flex-col", order.kitchenStatus === 'in-progress' && 'border-blue-500')}>
        <CardHeader className="pb-3">
            <div className="flex justify-between items-start">
                <div>
                    <CardTitle className="font-headline">{order.table}</CardTitle>
                    <CardDescription>
                        Masuk {formatDistanceToNow(order.createdAt, { addSuffix: true, locale: id })}
                    </CardDescription>
                     {order.notes && (
                        <div className="flex items-start gap-2 mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded-md text-yellow-800">
                           <MessageSquare className="w-4 h-4 mt-0.5 shrink-0"/>
                           <p className="text-xs">{order.notes}</p>
                        </div>
                    )}
                </div>
                 <div className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold",
                    order.kitchenStatus === 'pending' && "bg-yellow-100 text-yellow-800",
                    order.kitchenStatus === 'in-progress' && "bg-blue-100 text-blue-800",
                )}>
                    {order.kitchenStatus === 'pending' ? 'Menunggu' : 'Disiapkan'}
                </div>
            </div>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col justify-between">
            <div className="space-y-4">
                {order.items.map(item => {
                    const menuItem = menuItems.find(m => m.id === item.menuItemId);
                    return (
                        <div key={item.id} className="p-3 rounded-md bg-secondary/50">
                            <h4 className="font-semibold">{menuItem?.name} x{item.quantity}</h4>
                            <div className="text-xs text-muted-foreground italic mt-1 space-y-1">
                                {item.weightKg && <p>Berat: <span className="font-semibold not-italic text-foreground">{item.weightKg} kg</span></p>}
                                {item.cookingLevel && <p>Matang: <span className="font-semibold not-italic text-foreground capitalize">{item.cookingLevel.replace('-', ' ')}</span></p>}
                                {item.sideDishes && item.sideDishes.length > 0 && <p>Pendamping: <span className="font-semibold not-italic text-foreground">{item.sideDishes.join(', ')}</span></p>}
                                {item.notes && <p>Catatan: <span className="font-semibold not-italic text-foreground">{item.notes}</span></p>}
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2 mt-2">
                                {Array.from({ length: item.quantity }).map((_, index) => (
                                    <div key={index} className="flex items-center space-x-2 p-2 rounded-md bg-background">
                                        <Checkbox 
                                            id={`${item.id}-${index}`}
                                            checked={item.completedQuantities[index] === 1}
                                            onCheckedChange={(checked) => handleItemCompletionToggle(order.id, item.id, index, !!checked)}
                                        />
                                        <label
                                            htmlFor={`${item.id}-${index}`}
                                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                        >
                                            Item #{index + 1}
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )
                })}
            </div>
        </CardContent>
    </Card>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 h-[calc(100vh-220px)] overflow-y-auto pr-2">
        {activeOrders.length > 0 ? activeOrders.map(order => (
            <OrderCard key={order.id} order={order} />
        )) : (
        <Card className="col-span-full">
            <CardContent className="pt-6">
                <p className="text-center text-muted-foreground">Tidak ada pesanan aktif.</p>
            </CardContent>
        </Card>
        )}
    </div>
  );
}

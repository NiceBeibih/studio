
"use client";

import { useState, useEffect } from "react";
import { dataManager, type Order, type MenuItem, type KitchenStatus } from "@/lib/data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatDistanceToNow, format } from 'date-fns';
import { id } from 'date-fns/locale';
import { CheckCircle } from "lucide-react";

export default function CompletedOrdersList() {
  const [completedOrders, setCompletedOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

  useEffect(() => {
    const fetchAndSetData = () => {
        const allCompletedOrders = dataManager.orders
            .filter(o => o.status === 'open' && o.kitchenStatus === 'ready')
            .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));

        setCompletedOrders(allCompletedOrders);
        setMenuItems([...dataManager.menuItems]);
    };

    fetchAndSetData();
    const interval = setInterval(fetchAndSetData, 1000);
    return () => clearInterval(interval);
  }, []);


  const OrderCard = ({ order }: { order: Order }) => (
    <Card className="mb-4 border-green-500">
        <CardHeader className="pb-3">
            <div className="flex justify-between items-start">
                <div>
                    <CardTitle className="font-headline">{order.table}</CardTitle>
                    <CardDescription>
                        Selesai {formatDistanceToNow(order.updatedAt, { addSuffix: true, locale: id })}
                    </CardDescription>
                </div>
                 <div className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3"/>
                    Siap Diantar
                </div>
            </div>
        </CardHeader>
        <CardContent>
            <div className="space-y-2">
                {order.items.map(item => {
                    const menuItem = menuItems.find(m => m.id === item.menuItemId);
                    return (
                        <div key={item.id} className="p-2 rounded-md bg-secondary/50 text-sm text-muted-foreground flex justify-between">
                            <span>{menuItem?.name} <span className="font-semibold">x{item.quantity}</span></span>
                             <span className="text-xs">({format(order.createdAt, 'HH:mm')})</span>
                        </div>
                    );
                })}
            </div>
        </CardContent>
    </Card>
  );

  return (
    <div className="space-y-4 h-[calc(100vh-220px)] overflow-y-auto pr-2">
        {completedOrders.length > 0 ? completedOrders.map(order => (
            <OrderCard key={order.id} order={order} />
        )) : (
        <Card>
            <CardContent className="pt-6">
                <p className="text-center text-muted-foreground">Belum ada pesanan yang selesai.</p>
            </CardContent>
        </Card>
        )}
    </div>
  );
}


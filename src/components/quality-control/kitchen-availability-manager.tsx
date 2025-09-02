
"use client";

import { useState, useEffect } from "react";
import { dataManager, type Order, type MenuItem, type KitchenStatus } from "@/lib/data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Checkbox } from "../ui/checkbox";
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';

const kitchenStatusVariant: Record<KitchenStatus, 'default' | 'secondary' | 'destructive'> = {
    pending: 'secondary',
    'in-progress': 'default',
    ready: 'default'
};

const kitchenStatusText: Record<KitchenStatus, string> = {
    pending: 'Menunggu',
    'in-progress': 'Disiapkan',
    ready: 'Siap'
}

export default function KitchenAvailabilityManager() {
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [completedOrders, setCompletedOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const fetchAndSetData = () => {
        const allOpenOrders = dataManager.orders
            .filter(o => o.status === 'open')
            .sort((a, b) => a.updatedAt.getTime() - b.updatedAt.getTime());

        setActiveOrders(allOpenOrders.filter(o => o.kitchenStatus !== 'ready'));
        setCompletedOrders(allOpenOrders.filter(o => o.kitchenStatus === 'ready'));
        setMenuItems([...dataManager.menuItems]);
    };

    fetchAndSetData();
    const interval = setInterval(fetchAndSetData, 1000);
    return () => clearInterval(interval);
  }, []);


  const handleItemStatusChange = (orderId: string, orderItemId: string, quantityIndex: number) => {
    const order = dataManager.orders.find(o => o.id === orderId);
    if (!order) return;
    
    const itemToUpdate = order.items.find(i => i.id === orderItemId);
    if (!itemToUpdate) return;
    
    // Toggle completion status for the specific quantity index
    const isCompleted = itemToUpdate.completedQuantities.includes(quantityIndex);

    if (isCompleted) {
        itemToUpdate.completedQuantities = itemToUpdate.completedQuantities.filter(i => i !== quantityIndex);
    } else {
        itemToUpdate.completedQuantities.push(quantityIndex);
    }
    itemToUpdate.completedQuantity = itemToUpdate.completedQuantities.length;
    
    const menuItem = menuItems.find(m => m.id === itemToUpdate?.menuItemId);
    toast({
        title: "Status Item Diperbarui",
        description: `${menuItem?.name} #${quantityIndex + 1} untuk Meja ${order.table} ditandai sebagai ${!isCompleted ? 'selesai' : 'menunggu'}.`
    });

    // Recalculate overall kitchen status
    const allItemsCompleted = order.items.every(item => item.completedQuantity === item.quantity);
    const anyItemStarted = order.items.some(item => item.completedQuantity > 0);

    if (allItemsCompleted) {
        order.kitchenStatus = 'ready';
        toast({
            title: `Pesanan Siap!`,
            description: `Semua item untuk meja ${order.table} telah selesai.`,
            className: "bg-green-600 border-green-700 text-white"
        });
    } else if (anyItemStarted) {
        order.kitchenStatus = 'in-progress';
    } else {
        order.kitchenStatus = 'pending';
    }
    
    order.updatedAt = new Date();
  };

  const OrderCard = ({ order }: { order: Order }) => (
    <Card className={cn("mb-4", order.kitchenStatus === 'ready' ? "border-green-500" : "")}>
        <CardHeader className="pb-3">
            <div className="flex justify-between items-start">
                <div>
                    <CardTitle className="font-headline">{order.table}</CardTitle>
                    <CardDescription>
                        {order.customer.name} - {formatDistanceToNow(order.createdAt, { addSuffix: true, locale: id })}
                    </CardDescription>
                </div>
                <div className={cn("px-3 py-1 rounded-full text-xs font-semibold",
                    order.kitchenStatus === 'ready' ? "bg-green-100 text-green-800" : 
                    order.kitchenStatus === 'in-progress' ? "bg-blue-100 text-blue-800" :
                    "bg-gray-100 text-gray-800"
                )}>
                    {kitchenStatusText[order.kitchenStatus]}
                </div>
            </div>
        </CardHeader>
        <CardContent>
            <div className="space-y-4">
                {order.items.map(item => {
                    const menuItem = menuItems.find(m => m.id === item.menuItemId);
                    return (
                        <div key={item.id} className="p-3 rounded-md bg-secondary/50">
                            <p className="font-semibold">{menuItem?.name}</p>
                            {(item.cookingLevel || item.sideDishes?.length || item.notes) && (
                                <div className="text-xs text-muted-foreground pl-2 mt-1 mb-3 space-y-0.5 border-l-2 ml-1 pl-3">
                                    {item.cookingLevel && <p>Tingkat Kematangan: {item.cookingLevel}</p>}
                                    {item.sideDishes && item.sideDishes.length > 0 && <p>Lauk: {item.sideDishes.join(', ')}</p>}
                                    {item.notes && <p>Catatan: {item.notes}</p>}
                                </div>
                            )}
                            <div className="space-y-2 mt-2">
                                {Array.from({ length: item.quantity }).map((_, index) => (
                                    <div key={index} className="flex items-center space-x-3">
                                        <Checkbox
                                            id={`${item.id}-${index}`}
                                            checked={item.completedQuantities.includes(index)}
                                            onCheckedChange={() => handleItemStatusChange(order.id, item.id, index)}
                                        />
                                        <label htmlFor={`${item.id}-${index}`} className={cn("text-sm transition-colors", item.completedQuantities.includes(index) ? "text-muted-foreground line-through" : "text-foreground")}>
                                            {menuItem?.name} #{index + 1}
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
                 {order.notes && (
                    <div className="mt-4 p-3 bg-secondary rounded-md">
                        <h4 className="font-semibold">Catatan Pesanan Keseluruhan</h4>
                        <p className="text-sm text-muted-foreground">{order.notes}</p>
                    </div>
                )}
            </div>
        </CardContent>
    </Card>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        <div className="md:col-span-2">
             <Card>
                <CardHeader>
                    <CardTitle>Pesanan Aktif</CardTitle>
                    <CardDescription>Pesanan yang perlu disiapkan. Tandai setiap item setelah selesai.</CardDescription>
                </CardHeader>
            </Card>
            <div className="space-y-4 mt-4 h-[calc(100vh-220px)] overflow-y-auto pr-2">
                 {activeOrders.length > 0 ? activeOrders.map(order => (
                    <OrderCard key={order.id} order={order} />
                )) : (
                    <Card>
                        <CardContent className="pt-6">
                            <p className="text-center text-muted-foreground">Tidak ada pesanan aktif.</p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>

        <div className="md:col-span-1">
            <Card>
                <CardHeader>
                    <CardTitle>Selesai Dibuat</CardTitle>
                    <CardDescription>Pesanan yang siap diantar.</CardDescription>
                </CardHeader>
            </Card>
            <div className="space-y-4 mt-4 h-[calc(100vh-220px)] overflow-y-auto pr-2">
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
        </div>
    </div>
  );
}

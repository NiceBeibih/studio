"use client";

import { useState, useRef } from 'react';
import type { Order, MenuItem } from '@/lib/data';
import { useReactToPrint } from 'react-to-print';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';

const PrintBill = ({ order, menuItems }: { order: Order, menuItems: MenuItem[] }) => (
    <div className="p-6 font-sans text-black bg-white">
        <div className="text-center mb-6">
            <h1 className="text-2xl font-bold">SwiftPOS</h1>
            <p className="text-sm">Thank you for your visit!</p>
        </div>
        <div className="mb-4">
            <p><strong>Order ID:</strong> {order.id}</p>
            <p><strong>Table:</strong> {order.table}</p>
            <p><strong>Date:</strong> {new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <Separator className="my-4 bg-gray-300" />
        <ul>
            {order.items.map(item => {
                const menuItem = menuItems.find(m => m.id === item.menuItemId);
                return (
                    <li key={item.menuItemId} className="flex justify-between py-1">
                        <span>{menuItem?.name} x{item.quantity}</span>
                        <span>${(item.price * item.quantity).toFixed(2)}</span>
                    </li>
                );
            })}
        </ul>
        <Separator className="my-4 bg-gray-300" />
        <div className="flex justify-between font-bold text-lg">
            <p>Total</p>
            <p>${order.total.toFixed(2)}</p>
        </div>
        <div className="text-center mt-8 text-xs">
            <p>Come again soon!</p>
        </div>
    </div>
);

export default function BillingStation({ initialOrders, menuItems }: { initialOrders: Order[], menuItems: MenuItem[] }) {
    const [orders, setOrders] = useState<Order[]>(initialOrders);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    
    const billRef = useRef<HTMLDivElement>(null);

    const handlePrint = useReactToPrint({
        content: () => billRef.current,
    });

    const handleCloseBill = (orderId: string) => {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'closed' } : o));
        setSelectedOrder(null);
    };

    const openOrders = orders.filter(o => o.status === 'open');

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>Open Bills</CardTitle>
                    <CardDescription>{openOrders.length} bills currently open.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {openOrders.length > 0 ? openOrders.map(order => (
                            <div key={order.id} className="p-4 rounded-lg bg-secondary border border-border flex flex-col justify-between">
                                <div>
                                    <h3 className="font-bold font-headline">{order.table}</h3>
                                    <p className="text-sm text-muted-foreground">Order ID: {order.id}</p>
                                    <p className="font-semibold mt-2">${order.total.toFixed(2)}</p>
                                </div>
                                <Button className="mt-4 w-full" size="sm" onClick={() => setSelectedOrder(order)}>
                                    View Bill
                                </Button>
                            </div>
                        )) : <p className="text-muted-foreground col-span-full">No open bills.</p>}
                    </div>
                </CardContent>
            </Card>

            <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
                <DialogContent className="max-w-md">
                    {selectedOrder && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="font-headline">Bill for {selectedOrder.table}</DialogTitle>
                            </DialogHeader>
                            <div className="max-h-[60vh] overflow-y-auto p-1">
                                <div ref={billRef}>
                                    <PrintBill order={selectedOrder} menuItems={menuItems} />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setSelectedOrder(null)}>Cancel</Button>
                                <Button variant="secondary" onClick={handlePrint}>Print Bill</Button>
                                <Button onClick={() => handleCloseBill(selectedOrder.id)}>Pay & Close</Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

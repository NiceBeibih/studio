"use client";

import { useState, useRef, useEffect } from 'react';
import type { Order, MenuItem, OrderItem } from '@/lib/data';
import { dataManager } from '@/lib/data';
import { useReactToPrint } from 'react-to-print';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';

const PrintBill = ({ order }: { order: Order }) => (
    <div className="p-6 font-sans text-black bg-white">
        <div className="text-center mb-6">
            <h1 className="text-2xl font-bold">SwiftPOS</h1>
            <p className="text-sm">Terima kasih atas kunjungan Anda!</p>
        </div>
        <div className="mb-4">
            <p><strong>ID Pesanan:</strong> {order.id}</p>
            <p><strong>Meja:</strong> {order.table}</p>
            <p><strong>Tanggal:</strong> {new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <Separator className="my-4 bg-gray-300" />
        <ul>
            {order.items.map((item, index) => {
                const menuItem = dataManager.menuItems.find(m => m.id === item.menuItemId);
                const hasDiscount = item.discountAmount > 0;
                return (
                    <li key={`${item.menuItemId}-${index}`} className="py-1">
                        <div className="flex justify-between">
                          <span>{menuItem?.name} x{item.quantity}</span>
                          <span>Rp{(item.price * item.quantity).toLocaleString('id-ID')}</span>
                        </div>
                        {hasDiscount && (
                            <div className="flex justify-between pl-4 text-xs text-gray-600">
                                <span>(Harga asli: Rp{(item.originalPrice * item.quantity).toLocaleString('id-ID')})</span>
                                <span>-Rp{(item.discountAmount * item.quantity).toLocaleString('id-ID')}</span>
                            </div>
                        )}
                    </li>
                );
            })}
        </ul>
        <Separator className="my-4 bg-gray-300" />
        <div className='space-y-2'>
             <div className="flex justify-between">
                <p>Subtotal</p>
                <p>Rp{order.subtotal.toLocaleString('id-ID')}</p>
            </div>
             {order.totalDiscount > 0 && (
                <div className="flex justify-between text-green-600">
                    <p>Total Diskon</p>
                    <p>- Rp{order.totalDiscount.toLocaleString('id-ID')}</p>
                </div>
             )}
             <div className="flex justify-between">
                <p>Pajak (10%)</p>
                <p>Rp{order.tax.toLocaleString('id-ID')}</p>
            </div>
            <div className="flex justify-between font-bold text-lg">
                <p>Total</p>
                <p>Rp{order.total.toLocaleString('id-ID')}</p>
            </div>
        </div>
        <div className="text-center mt-8 text-xs">
            <p>Silakan datang kembali!</p>
        </div>
    </div>
);

export default function BillingStation() {
    const [orders, setOrders] = useState<Order[]>(dataManager.orders);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    
    const billRef = useRef<HTMLDivElement>(null);

    // This effect will re-sync the component state if the global dataManager changes
    useEffect(() => {
        const interval = setInterval(() => {
            setOrders([...dataManager.orders]);
        }, 1000); // Poll every second for changes
        return () => clearInterval(interval);
    }, []);

    const handlePrint = useReactToPrint({
        content: () => billRef.current,
    });

    const handleCloseBill = (orderId: string) => {
        dataManager.orders = dataManager.orders.map(o => o.id === orderId ? { ...o, status: 'closed' } : o)
        setOrders([...dataManager.orders]);
        setSelectedOrder(null);
    };

    const openOrders = orders.filter(o => o.status === 'open');

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>Tagihan Terbuka</CardTitle>
                    <CardDescription>{openOrders.length} tagihan saat ini terbuka.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {openOrders.length > 0 ? openOrders.map(order => (
                            <div key={order.id} className="p-4 rounded-lg bg-secondary border border-border flex flex-col justify-between">
                                <div>
                                    <h3 className="font-bold font-headline">{order.table}</h3>
                                    <p className="text-sm text-muted-foreground">ID Pesanan: {order.id}</p>
                                    <p className="font-semibold mt-2">Rp{order.total.toLocaleString('id-ID')}</p>
                                </div>
                                <Button className="mt-4 w-full" size="sm" onClick={() => setSelectedOrder(order)}>
                                    Lihat Tagihan
                                </Button>
                            </div>
                        )) : <p className="text-muted-foreground col-span-full">Tidak ada tagihan terbuka.</p>}
                    </div>
                </CardContent>
            </Card>

            <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
                <DialogContent className="max-w-md">
                    {selectedOrder && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="font-headline">Tagihan untuk {selectedOrder.table}</DialogTitle>
                            </DialogHeader>
                            <div className="max-h-[60vh] overflow-y-auto p-1">
                                <div ref={billRef}>
                                    <PrintBill order={selectedOrder} />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setSelectedOrder(null)}>Batal</Button>
                                <Button variant="secondary" onClick={handlePrint}>Cetak Tagihan</Button>
                                <Button onClick={() => handleCloseBill(selectedOrder.id)}>Bayar & Tutup</Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

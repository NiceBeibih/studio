
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { dataManager, type Order, type MenuItem } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from '@/lib/utils';


export default function ReservationList() {
    const [reservations, setReservations] = useState<Order[]>([]);
    const [tables] = useState(dataManager.tables);
    const [allOrders, setAllOrders] = useState(dataManager.orders);
    const [selectedReservation, setSelectedReservation] = useState<Order | null>(null);
    const [targetTables, setTargetTables] = useState<string[]>([]);
    const { toast } = useToast();
    const router = useRouter();

    useEffect(() => {
        refreshState();
        const interval = setInterval(refreshState, 2000); // Poll for updates
        return () => clearInterval(interval);
    }, []);

    const refreshState = () => {
        const sortedReservations = dataManager.orders
            .filter(o => o.status === 'reserved' && o.reservationDateTime && o.reservationDateTime >= new Date(new Date().setHours(0,0,0,0)))
            .sort((a, b) => a.reservationDateTime!.getTime() - b.reservationDateTime!.getTime());
        setReservations(sortedReservations);
        setAllOrders([...dataManager.orders]);
    };

    const handleAssignTable = () => {
        if (!selectedReservation || targetTables.length === 0) {
            toast({ title: "Error", description: "Pilih reservasi dan meja tujuan.", variant: "destructive" });
            return;
        }

        const mainTable = targetTables[0];
        const mergedTables = targetTables.slice(1);
        
        const updatedOrder: Order = {
            ...selectedReservation,
            status: 'open',
            table: mainTable,
            mergedWith: mergedTables.length > 0 ? mergedTables : undefined,
        };

        const { subtotal, totalDiscount, tax, total } = calculateTotals(updatedOrder.items);
        updatedOrder.subtotal = subtotal;
        updatedOrder.totalDiscount = totalDiscount;
        updatedOrder.tax = tax;
        updatedOrder.total = total;

        dataManager.orders = dataManager.orders.map(o => o.id === selectedReservation.id ? updatedOrder : o);

        toast({ title: "Sukses", description: `Reservasi untuk ${selectedReservation.customer.name} telah ditempatkan di meja ${targetTables.join(', ')}.` });
        
        refreshState();
        setSelectedReservation(null);
        setTargetTables([]);
        router.push('/waitstaff'); // Navigate to order station
    };

    const calculateTotals = (items: OrderItem[]) => {
      const TAX_RATE = 0.10;
      const subtotal = items.reduce((acc, item) => acc + item.originalPrice * item.quantity, 0);
      const totalDiscount = items.reduce((acc, item) => acc + item.discountAmount * item.quantity, 0);
      const priceAfterDiscount = subtotal - totalDiscount;
      const tax = priceAfterDiscount * TAX_RATE;
      const total = priceAfterDiscount + tax;
      return { subtotal, totalDiscount, tax, total };
    };

    type OrderItem = {
      menuItemId: string;
      quantity: number;
      price: number;
      originalPrice: number;
      discountAmount: number;
    };

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>Reservasi Akan Datang</CardTitle>
                    <CardDescription>Daftar semua reservasi yang telah dijadwalkan.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Waktu</TableHead>
                                <TableHead>Pelanggan</TableHead>
                                <TableHead>Pax</TableHead>
                                <TableHead>Item Dipesan</TableHead>
                                <TableHead className="text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {reservations.map(res => (
                                <TableRow key={res.id}>
                                    <TableCell className="font-medium">{format(res.reservationDateTime!, 'HH:mm')} <br/><span className='text-xs text-muted-foreground'>{format(res.reservationDateTime!, 'dd MMM yyyy')}</span></TableCell>
                                    <TableCell>{res.customer.name}</TableCell>
                                    <TableCell>{res.pax}</TableCell>
                                    <TableCell>{res.items.length > 0 ? `${res.items.reduce((acc, i) => acc + i.quantity, 0)} item` : '-'}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="default" size="sm" onClick={() => setSelectedReservation(res)}>
                                            Tempatkan ke Meja
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {reservations.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center text-muted-foreground">Tidak ada reservasi untuk hari ini.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Dialog open={!!selectedReservation} onOpenChange={() => setSelectedReservation(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tempatkan Reservasi ke Meja</DialogTitle>
                        <DialogDescription>
                            Pilih satu atau lebih meja untuk reservasi atas nama <span className='font-bold'>{selectedReservation?.customer.name}</span> ({selectedReservation?.pax} pax).
                        </DialogDescription>
                    </DialogHeader>
                    <div className='py-4'>
                        <Label>Pilih Meja yang Tersedia</Label>
                         <ScrollArea className="h-60 rounded-md border p-2 mt-2">
                            <div className="space-y-2">
                                {tables
                                    .filter(t => !allOrders.some(o => (o.table === t.name || (o.mergedWith && o.mergedWith.includes(t.name))) && o.status !== 'closed'))
                                    .map(t => (
                                        <div key={t.id} className="flex items-center space-x-2">
                                            <Checkbox
                                                id={`assign-${t.id}`}
                                                checked={targetTables.includes(t.name)}
                                                onCheckedChange={(checked) => {
                                                    setTargetTables(prev =>
                                                        checked
                                                            ? [...prev, t.name]
                                                            : prev.filter(name => name !== t.name)
                                                    );
                                                }}
                                            />
                                            <label htmlFor={`assign-${t.id}`} className={cn("text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70", targetTables.includes(t.name) && "text-primary")}>
                                                {t.name}
                                            </label>
                                        </div>
                                    ))}
                            </div>
                        </ScrollArea>
                        {targetTables.length > 0 && <p className='text-sm mt-2 text-muted-foreground'>Meja dipilih: <span className='font-semibold text-foreground'>{targetTables.join(', ')}</span></p>}
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setSelectedReservation(null)}>Batal</Button>
                        <Button onClick={handleAssignTable} disabled={targetTables.length === 0}>Konfirmasi & Buat Pesanan</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

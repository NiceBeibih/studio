

"use client";

import React, { useState, useRef, useEffect } from 'react';
import type { Order, MenuItem, OrderItem, PaymentMethod } from '@/lib/data';
import { dataManager } from '@/lib/data';
import { useReactToPrint } from 'react-to-print';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Label } from '../ui/label';
import { useToast } from '@/hooks/use-toast';
import { Banknote, CreditCard, Landmark, Smartphone, Pencil, Printer, Minus, Plus } from 'lucide-react';
import OrderFormDialog from '../shared/order-form-dialog';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

const paymentMethodOptions: { value: PaymentMethod; label: string; icon: React.ReactNode }[] = [
    { value: 'cash', label: 'Tunai', icon: <Banknote className="w-5 h-5 mr-2" /> },
    { value: 'qris', label: 'QRIS', icon: <Smartphone className="w-5 h-5 mr-2" /> },
    { value: 'credit-card', label: 'Kartu Kredit', icon: <CreditCard className="w-5 h-5 mr-2" /> },
    { value: 'debit-card', label: 'Kartu Debit', icon: <CreditCard className="w-5 h-5 mr-2" /> },
    { value: 'bank-transfer', label: 'Transfer Bank', icon: <Landmark className="w-5 h-5 mr-2" /> },
];

const PrintBill = React.forwardRef<HTMLDivElement, { order: Order, paymentMethod?: PaymentMethod }>((props, ref) => {
    const { order, paymentMethod } = props;
    const menuItems = dataManager.menuItems;
    return (
    <div ref={ref} className="p-6 font-sans text-black bg-white">
        <div className="text-center mb-6">
            <h1 className="text-3xl font-bold font-headline">Ijoijo</h1>
            <p className="text-xs">Jl. Raya No. 123, Kota Koding, 12345</p>
            <p className="text-xs">Kasir: {localStorage.getItem('username') || 'Kasir'}</p>
        </div>
        <div className="mb-4 text-xs">
            <p><strong>ID Pesanan:</strong> {order.id}</p>
            <p><strong>Meja:</strong> {order.table}</p>
            <p><strong>Tanggal:</strong> {new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <Separator className="my-2 bg-gray-300 border-dashed" />
        <table className="w-full text-xs">
            <thead>
                <tr>
                    <th className="text-left py-1">Item</th>
                    <th className="text-right py-1">Harga</th>
                </tr>
            </thead>
            <tbody>
            {order.items.map((item, index) => {
                const menuItem = menuItems.find(m => m.id === item.menuItemId);
                let mainText = menuItem?.name || 'Item tidak dikenal';
                let subText = '';
                
                if (menuItem?.itemType === 'steak') {
                    mainText = `Steak`;
                    subText = `${menuItem.name}`;
                } else if (item.notes?.toLowerCase() === 'no sugar') {
                    subText = 'No Sugar';
                }

                return (
                    <tr key={`${item.menuItemId}-${index}`} className="border-b border-dashed">
                         <td className="py-1 align-top">
                            {mainText}
                            {subText && <div className="text-gray-600">{subText}</div>}
                         </td>
                         <td className="py-1 align-top text-right">Rp{(item.price * item.quantity).toLocaleString('id-ID')}</td>
                    </tr>
                );
            })}
            </tbody>
        </table>
        <Separator className="my-2 bg-gray-300 border-dashed" />
        <div className='space-y-1 text-xs'>
            <div className="flex justify-between font-bold text-base">
                <p>Total</p>
                <p>Rp{order.total.toLocaleString('id-ID')}</p>
            </div>
        </div>
        <div className="text-center mt-6 text-xs">
            <p>-- Terima Kasih --</p>
        </div>
    </div>
)});
PrintBill.displayName = 'PrintBill';

const PrintConfigDialog = ({ open, onOpenChange, onPrint, onFinalizeBill, isPayment = false }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onPrint: () => void;
    onFinalizeBill?: () => void;
    isPayment?: boolean;
}) => {
    const [copies, setCopies] = useState(1);

    const handlePrintClick = () => {
        // In a real scenario, you might pass copies to a print service.
        // Here, it's just for show before the browser dialog.
        onOpenChange(false);
        onPrint();
        if(onFinalizeBill) {
            onFinalizeBill();
        }
    };
    
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Pengaturan Cetak</DialogTitle>
                    <DialogDescription>Konfigurasi cetak untuk tagihan.</DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-4">
                    <div>
                        <Label htmlFor="printer-select">Printer</Label>
                         <Select defaultValue="default-printer">
                            <SelectTrigger id="printer-select">
                                <SelectValue placeholder="Pilih printer..." />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="default-printer">Printer Kasir (Default)</SelectItem>
                                <SelectItem value="save-as-pdf">Simpan sebagai PDF</SelectItem>
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground mt-1">
                           Catatan: Pemilihan printer akhir dan opsi PDF ditangani oleh dialog cetak browser Anda.
                        </p>
                    </div>
                    <div>
                        <Label htmlFor="copies-input">Salinan</Label>
                        <div className="flex items-center gap-2">
                           <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCopies(c => Math.max(1, c - 1))}><Minus className="h-4 w-4"/></Button>
                           <Input id="copies-input" type="number" className="w-16 h-8 text-center" value={copies} onChange={(e) => setCopies(parseInt(e.target.value) || 1)} />
                           <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCopies(c => c + 1)}><Plus className="h-4 w-4"/></Button>
                        </div>
                    </div>
                </div>
                 <DialogFooter>
                    <Button variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
                    <Button onClick={handlePrintClick}>
                        <Printer className="mr-2 h-4 w-4" />
                        {isPayment ? 'Cetak & Konfirmasi Pembayaran' : 'Cetak'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};


export default function BillingStation() {
    const [orders, setOrders] = useState<Order[]>(dataManager.orders);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
    const [isPrintConfigOpen, setIsPrintConfigOpen] = useState(false);
    const [isPrintFromPayment, setIsPrintFromPayment] = useState(false);
    const [isOrderFormOpen, setIsOrderFormOpen] = useState(false);
    const [orderToEdit, setOrderToEdit] = useState<Order | null>(null);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | null>(null);
    const { toast } = useToast();
    
    const billRef = useRef<HTMLDivElement>(null);

    const refreshState = () => {
        setOrders([...dataManager.orders]);
    };

    // This effect will re-sync the component state if the global dataManager changes
    useEffect(() => {
        const interval = setInterval(() => {
            refreshState();
        }, 1000); // Poll every second for changes
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (selectedOrder) {
            const updatedOrder = dataManager.orders.find(o => o.id === selectedOrder.id);
            if (updatedOrder) {
                setSelectedOrder(updatedOrder);
            } else {
                setSelectedOrder(null);
            }
        }
    }, [orders, selectedOrder]);


    const handlePrint = useReactToPrint({
        content: () => billRef.current,
    });

    const handleOpenPaymentDialog = () => {
        if (!selectedOrder) return;
        setIsPaymentDialogOpen(true);
    };
    
    const handleOpenPrintConfig = (fromPayment: boolean = false) => {
        if(!selectedOrder) return;
        setIsPrintFromPayment(fromPayment);
        setIsPrintConfigOpen(true);
    }

    const handleEditOrder = () => {
        if (!selectedOrder) return;
        setOrderToEdit(selectedOrder);
        setIsOrderFormOpen(true);
    };
    
    const closeAndToast = (order: Order) => {
      refreshState();
      setSelectedOrder(null);
      setIsPaymentDialogOpen(false);
      setSelectedPaymentMethod(null);
      toast({
          title: "Pembayaran Berhasil",
          description: `Tagihan untuk meja ${order.table} telah ditutup.`,
      });
    }

    const handleCloseBill = () => {
        if (!selectedOrder || !selectedPaymentMethod) {
            toast({
                title: "Error",
                description: "Silakan pilih metode pembayaran.",
                variant: "destructive",
            });
            return;
        }

        const orderToClose = selectedOrder;
        dataManager.orders = dataManager.orders.map(o => o.id === orderToClose.id ? { ...o, status: 'closed', paymentMethod: selectedPaymentMethod } : o)
        
        closeAndToast(orderToClose);
    };

    const handleCloseAndPrintBill = () => {
        if (!selectedOrder || !selectedPaymentMethod) {
             toast({
                title: "Error",
                description: "Silakan pilih metode pembayaran.",
                variant: "destructive",
            });
            return;
        }
        setIsPaymentDialogOpen(false); // Close payment dialog
        handleOpenPrintConfig(true); // Open print config dialog
    }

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

            <Dialog open={!!selectedOrder && !isOrderFormOpen && !isPaymentDialogOpen && !isPrintConfigOpen} onOpenChange={(isOpen) => {
                if (!isOpen) setSelectedOrder(null);
            }}>
                <DialogContent className="max-w-md">
                    {selectedOrder && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="font-headline">Tagihan untuk {selectedOrder.table}</DialogTitle>
                            </DialogHeader>
                            <div className="max-h-[60vh] overflow-y-auto p-1">
                                <div className="hidden">
                                     <PrintBill ref={billRef} order={selectedOrder} paymentMethod={selectedPaymentMethod ?? undefined} />
                                </div>
                                <div className="p-6 font-sans text-foreground bg-card">
                                    <div className="text-center mb-6">
                                        <h1 className="text-2xl font-bold">IjoPOS</h1>
                                        <p className="text-sm text-muted-foreground">Terima kasih atas kunjungan Anda!</p>
                                    </div>
                                    <div className="mb-4 text-sm">
                                        <p><strong>ID Pesanan:</strong> {selectedOrder.id}</p>
                                        <p><strong>Meja:</strong> {selectedOrder.table}</p>
                                        <p><strong>Tanggal:</strong> {new Date(selectedOrder.createdAt).toLocaleString()}</p>
                                    </div>
                                    <Separator className="my-4 bg-border" />
                                    <ul className="text-sm">
                                        {selectedOrder.items.map((item, index) => {
                                            const menuItem = dataManager.menuItems.find(m => m.id === item.menuItemId);
                                            const hasDiscount = item.discountAmount > 0;
                                            return (
                                                <li key={`${item.menuItemId}-${index}`} className="py-2 border-b border-border">
                                                    <div className="flex justify-between">
                                                      <span className="font-semibold">{menuItem?.name} x{item.quantity}</span>
                                                      <span>Rp{(item.price * item.quantity).toLocaleString('id-ID')}</span>
                                                    </div>
                                                    {hasDiscount && (
                                                        <div className="flex justify-between pl-4 text-xs text-green-500">
                                                            <span>(Diskon)</span>
                                                            <span>-Rp{(item.discountAmount * item.quantity).toLocaleString('id-ID')}</span>
                                                        </div>
                                                    )}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                    <Separator className="my-4 bg-border" />
                                    <div className='space-y-2 text-sm'>
                                         <div className="flex justify-between">
                                            <p>Subtotal</p>
                                            <p>Rp{selectedOrder.subtotal.toLocaleString('id-ID')}</p>
                                        </div>
                                         {selectedOrder.totalDiscount > 0 && (
                                            <div className="flex justify-between text-green-500">
                                                <p>Total Diskon</p>
                                                <p>- Rp{selectedOrder.totalDiscount.toLocaleString('id-ID')}</p>
                                            </div>
                                         )}
                                         <div className="flex justify-between">
                                            <p>Pajak (10%)</p>
                                            <p>Rp{selectedOrder.tax.toLocaleString('id-ID')}</p>
                                        </div>
                                        <div className="flex justify-between font-bold text-lg">
                                            <p>Total</p>
                                            <p>Rp{selectedOrder.total.toLocaleString('id-ID')}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <DialogFooter className="justify-between">
                                <Button variant="secondary" onClick={handleEditOrder}><Pencil className="mr-2 h-4 w-4" /> Edit Pesanan</Button>
                                <div className='flex gap-2'>
                                    <Button variant="outline" onClick={() => setSelectedOrder(null)}>Batal</Button>
                                    <Button variant="outline" onClick={() => handleOpenPrintConfig(false)}>Cetak</Button>
                                    <Button onClick={handleOpenPaymentDialog}>Bayar</Button>
                                </div>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

             <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Pilih Metode Pembayaran</DialogTitle>
                        <DialogDescription>
                            Pilih metode yang digunakan pelanggan untuk membayar tagihan sebesar Rp{selectedOrder?.total.toLocaleString('id-ID')}.
                        </DialogDescription>
                    </DialogHeader>
                    <RadioGroup 
                        className="py-4 grid grid-cols-2 gap-4" 
                        onValueChange={(value) => setSelectedPaymentMethod(value as PaymentMethod)}
                        value={selectedPaymentMethod ?? undefined}
                    >
                        {paymentMethodOptions.map((option) => (
                           <Label key={option.value} htmlFor={option.value} className="flex items-center space-x-2 border rounded-md p-3 hover:bg-accent cursor-pointer has-[:checked]:bg-accent has-[:checked]:border-primary">
                                <RadioGroupItem value={option.value} id={option.value} />
                                {option.icon}
                                <span>{option.label}</span>
                            </Label>
                        ))}
                    </RadioGroup>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsPaymentDialogOpen(false)}>Batal</Button>
                        <div className="flex gap-2">
                            <Button onClick={handleCloseBill} disabled={!selectedPaymentMethod}>
                                Konfirmasi Pembayaran
                            </Button>
                            <Button onClick={handleCloseAndPrintBill} disabled={!selectedPaymentMethod}>
                                <Printer className="mr-2 h-4 w-4" /> Cetak & Konfirmasi
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {selectedOrder && (
                <PrintConfigDialog
                    open={isPrintConfigOpen}
                    onOpenChange={setIsPrintConfigOpen}
                    onPrint={handlePrint}
                    isPayment={isPrintFromPayment}
                    onFinalizeBill={() => {
                        if (isPrintFromPayment) {
                            handleCloseBill();
                        }
                    }}
                />
            )}
            
            {isOrderFormOpen && (
                <OrderFormDialog
                    isOpen={isOrderFormOpen}
                    onOpenChange={setIsOrderFormOpen}
                    orderToEdit={orderToEdit}
                    tableName={orderToEdit?.table || null}
                    onOrderUpdate={() => {
                        refreshState();
                    }}
                />
            )}
        </>
    );
}


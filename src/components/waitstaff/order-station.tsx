
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
  DialogClose
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { PlusCircle, Trash, Utensils, Move, Merge, CalendarClock } from "lucide-react";
import type { Order, MenuItem, OrderItem } from "@/lib/data";
import { dataManager } from "@/lib/data";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

const orderFormSchema = z.object({
  table: z.string().min(1),
  customerName: z.string().min(1, "Customer name is required."),
  customerPhone: z.string().optional(),
  customerType: z.enum(["new", "repeat"]),
  customerLocation: z.string().min(1, "Location is required."),
  notes: z.string().optional(),
}).refine(data => data.customerType === 'new' ? (data.customerPhone && data.customerPhone.length > 0) : true, {
  message: "Phone number is required for new customers.",
  path: ["customerPhone"],
});

const reservationFormSchema = z.object({
    table: z.string().min(1),
    customerName: z.string().min(1, "Customer name is required."),
    notes: z.string().optional(),
});

type OrderFormValues = z.infer<typeof orderFormSchema>;
type ReservationFormValues = z.infer<typeof reservationFormSchema>;

export default function OrderStation() {
  const [orders, setOrders] = useState<Order[]>(dataManager.orders);
  const [menuItemsData, setMenuItemsData] = useState<MenuItem[]>(dataManager.menuItems);
  const [tables] = useState(dataManager.tables);
  const [isOrderFormOpen, setIsOrderFormOpen] = useState(false);
  const [isReservationFormOpen, setIsReservationFormOpen] = useState(false);
  const [isMoveTableDialogOpen, setIsMoveTableDialogOpen] = useState(false);
  const [isMergeTableDialogOpen, setIsMergeTableDialogOpen] = useState(false);
  const [moveTargetTable, setMoveTargetTable] = useState('');
  const [mergeSourceTable, setMergeSourceTable] = useState('');
  const [mergeDestTable, setMergeDestTable] = useState('');
  const [currentOrderItems, setCurrentOrderItems] = useState<OrderItem[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const { toast } = useToast();

  const orderForm = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
        customerType: "new",
        customerName: "",
        customerPhone: "",
        customerLocation: "",
        notes: "",
    },
  });

  const reservationForm = useForm<ReservationFormValues>({
      resolver: zodResolver(reservationFormSchema),
      defaultValues: {
          customerName: "",
          notes: "",
      }
  });
  
  const refreshStateFromDataManager = () => {
    setOrders([...dataManager.orders]);
    setMenuItemsData([...dataManager.menuItems]);
  }

  const openOrderForTable = (tableName: string) => {
    const existingOrder = dataManager.orders.find(o => o.table === tableName && o.status !== 'closed');
    setSelectedTable(tableName);

    if (existingOrder) {
        setEditingOrder(existingOrder);
        orderForm.reset({
            table: existingOrder.table,
            customerName: existingOrder.customer.name,
            customerPhone: existingOrder.customer.phone || '',
            customerLocation: existingOrder.customer.location || '',
            customerType: existingOrder.customer.type || 'new',
            notes: existingOrder.notes || '',
        });
        setCurrentOrderItems(existingOrder.items);
    } else {
        setEditingOrder(null);
        orderForm.reset({
            table: tableName,
            customerName: "",
            customerPhone: "",
            customerLocation: "",
            customerType: "new",
            notes: "",
        });
        setCurrentOrderItems([]);
    }
    setIsOrderFormOpen(true);
  };
  
  const openReservationForTable = (tableName: string) => {
    setSelectedTable(tableName);
    reservationForm.reset({ table: tableName, customerName: "", notes: "" });
    setIsReservationFormOpen(true);
  };

  const handleAddItem = (menuItemId: string) => {
    const item = menuItemsData.find(m => m.id === menuItemId);
    if (!item || item.availability === 'sold-out') {
      toast({ title: "Item not available", description: `${item?.name || 'Item'} is currently sold out.`, variant: "destructive" });
      return;
    }

    setCurrentOrderItems(prev => {
        const existing = prev.find(i => i.menuItemId === menuItemId);
        if (existing) {
            return prev.map(i => i.menuItemId === menuItemId ? {...i, quantity: i.quantity + 1} : i);
        }
        return [...prev, { menuItemId, quantity: 1, price: item.price }];
    });
  };

  const handleRemoveItem = (menuItemId: string) => {
     setCurrentOrderItems(prev => {
        const existing = prev.find(i => i.menuItemId === menuItemId);
        if (existing && existing.quantity > 1) {
            return prev.map(i => i.menuItemId === menuItemId ? {...i, quantity: i.quantity - 1} : i);
        }
        return prev.filter(i => i.menuItemId !== menuItemId);
     });
  }

  const calculateTotal = () => {
    return currentOrderItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  }

  const onOrderSubmit = (data: OrderFormValues) => {
    if (currentOrderItems.length === 0) {
        toast({
          title: "Empty Order",
          description: "Please add at least one item to the order.",
          variant: "destructive",
        });
        return;
    }

    if (editingOrder) {
        const updatedOrder: Order = {
            ...editingOrder,
            status: 'open',
            customer: {
                name: data.customerName,
                phone: data.customerPhone || '',
                type: data.customerType,
                location: data.customerLocation
            },
            items: currentOrderItems,
            total: calculateTotal(),
            notes: data.notes,
        };
        dataManager.orders = dataManager.orders.map(o => o.id === editingOrder.id ? updatedOrder : o);
        toast({ title: "Success", description: "Order updated successfully." });
    } else {
        const newOrder: Order = {
            id: `ORD${Date.now()}`,
            table: data.table,
            customer: {
                name: data.customerName,
                phone: data.customerPhone || '',
                type: data.customerType,
                location: data.customerLocation
            },
            items: currentOrderItems,
            status: 'open',
            total: calculateTotal(),
            createdAt: new Date(),
            notes: data.notes,
        };
        dataManager.orders.push(newOrder);
        toast({ title: "Success", description: "New order created." });
    }
    
    refreshStateFromDataManager();
    setIsOrderFormOpen(false);
    setEditingOrder(null);
  };
  
  const onReservationSubmit = (data: ReservationFormValues) => {
    const newReservation: Order = {
        id: `RES${Date.now()}`,
        table: data.table,
        customer: { name: data.customerName },
        items: [],
        status: 'reserved',
        total: 0,
        createdAt: new Date(),
        notes: data.notes,
    };
    dataManager.orders.push(newReservation);
    toast({ title: "Success", description: `Table ${data.table} reserved for ${data.customerName}.` });
    
    refreshStateFromDataManager();
    setIsReservationFormOpen(false);
  }
  
  const handleMoveTable = () => {
    if (!editingOrder || !moveTargetTable) {
        toast({ title: "Error", description: "No order or target table selected.", variant: "destructive" });
        return;
    }

    const isTargetTableOccupied = dataManager.orders.some(o => o.table === moveTargetTable && o.status !== 'closed');
    if (isTargetTableOccupied) {
        toast({ title: "Error", description: "Target table is already occupied.", variant: "destructive" });
        return;
    }
    
    dataManager.orders = dataManager.orders.map(o =>
      o.id === editingOrder.id ? { ...o, table: moveTargetTable } : o
    );

    toast({ title: "Success", description: `Order moved from ${editingOrder.table} to ${moveTargetTable}.` });
    refreshStateFromDataManager();
    setIsMoveTableDialogOpen(false);
    setIsOrderFormOpen(false);
    setEditingOrder(null);
  }

  const handleMergeTable = () => {
    const destOrder = dataManager.orders.find(o => o.table === mergeDestTable && o.status !== 'closed');

    if (!destOrder) {
      toast({ title: "Error", description: "Destination table must have an active order or reservation.", variant: "destructive" });
      return;
    }

    const isSourceTableOccupied = dataManager.orders.some(o => o.table === mergeSourceTable && o.status !== 'closed');
    if (isSourceTableOccupied) {
        toast({ title: "Error", description: "Source table must be empty.", variant: "destructive" });
        return;
    }

    if (mergeSourceTable === mergeDestTable) {
      toast({ title: "Error", description: "Source and destination tables cannot be the same.", variant: "destructive" });
      return;
    }

    // Update destination order
    destOrder.mergedWith = [...(destOrder.mergedWith || []), mergeSourceTable];

    toast({ title: "Success", description: `Table ${mergeSourceTable} merged into ${mergeDestTable}` });
    
    refreshStateFromDataManager();
    setIsMergeTableDialogOpen(false);
    setMergeSourceTable('');
    setMergeDestTable('');
  }
  
  return (
    <>
      <div className="flex justify-end gap-4 mb-4">
        <Dialog open={isMergeTableDialogOpen} onOpenChange={setIsMergeTableDialogOpen}>
            <DialogTrigger asChild>
                <Button variant="outline">
                    <Merge className="mr-2 h-4 w-4"/> Gabung Meja
                </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Gabung Meja</DialogTitle>
              </DialogHeader>
              <div className="py-4 space-y-4">
                <div>
                  <Label htmlFor="merge-dest-table">Meja Tujuan (Harus ada pesanan/reservasi)</Label>
                   <Select onValueChange={setMergeDestTable} value={mergeDestTable}>
                    <SelectTrigger id="merge-dest-table"><SelectValue placeholder="Pilih meja tujuan..." /></SelectTrigger>
                    <SelectContent>
                      {orders.filter(o => o.status !== 'closed' && o.table !== mergeSourceTable).map(o => <SelectItem key={o.id} value={o.table}>{o.table} ({o.customer.name})</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="merge-source-table">Meja Sumber (Hanya meja kosong)</Label>
                  <Select onValueChange={setMergeSourceTable} value={mergeSourceTable}>
                    <SelectTrigger id="merge-source-table"><SelectValue placeholder="Pilih meja sumber..." /></SelectTrigger>
                    <SelectContent>
                      {tables
                        .filter(t => !orders.some(o => o.table === t.name && o.status !== 'closed')) // Only empty tables
                        .filter(t => t.name !== mergeDestTable) // Not the same as destination
                        .map(t => <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setIsMergeTableDialogOpen(false)}>Batal</Button>
                <Button onClick={handleMergeTable} disabled={!mergeSourceTable || !mergeDestTable}>Gabungkan</Button>
              </DialogFooter>
            </DialogContent>
        </Dialog>
        <Dialog open={isReservationFormOpen} onOpenChange={setIsReservationFormOpen}>
            <DialogTrigger asChild>
                <Button>
                    <CalendarClock className="mr-2 h-4 w-4"/> Buat Reservasi
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader><DialogTitle>Buat Reservasi Baru</DialogTitle></DialogHeader>
                <Form {...reservationForm}>
                    <form id="reservation-form" onSubmit={reservationForm.handleSubmit(onReservationSubmit)} className="space-y-4 py-4">
                        <FormField control={reservationForm.control} name="table" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Meja</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger><SelectValue placeholder="Pilih meja untuk reservasi..." /></SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {tables.filter(t => !orders.some(o => o.table === t.name && o.status !== 'closed')).map(t => <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={reservationForm.control} name="customerName" render={({ field }) => (
                            <FormItem><FormLabel>Nama Pelanggan</FormLabel><FormControl><Input {...field} placeholder="Masukkan nama pelanggan" /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={reservationForm.control} name="notes" render={({ field }) => (
                            <FormItem><FormLabel>Catatan (Opsional)</FormLabel><FormControl><Textarea {...field} placeholder="Cth: Kursi bayi, dekat jendela" /></FormControl><FormMessage /></FormItem>
                        )}/>
                    </form>
                </Form>
                 <DialogFooter className="sm:justify-between">
                    <Dialog open={isMergeTableDialogOpen} onOpenChange={setIsMergeTableDialogOpen}>
                        <DialogTrigger asChild>
                            <Button variant="outline">
                                <Merge className="mr-2 h-4 w-4"/> Gabung Meja
                            </Button>
                        </DialogTrigger>
                         <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Gabung Meja untuk Reservasi</DialogTitle>
                            </DialogHeader>
                            <div className="py-4 space-y-4">
                                <div>
                                <Label htmlFor="merge-dest-table">Meja Tujuan (Meja reservasi saat ini)</Label>
                                <Input id="merge-dest-table" value={reservationForm.watch('table')} disabled />
                                </div>
                                <div>
                                <Label htmlFor="merge-source-table">Meja Sumber (Hanya meja kosong)</Label>
                                <Select onValueChange={setMergeSourceTable} value={mergeSourceTable}>
                                    <SelectTrigger id="merge-source-table"><SelectValue placeholder="Pilih meja sumber..." /></SelectTrigger>
                                    <SelectContent>
                                    {tables
                                        .filter(t => !orders.some(o => o.table === t.name && o.status !== 'closed'))
                                        .filter(t => t.name !== reservationForm.watch('table'))
                                        .map(t => <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="ghost" onClick={() => setIsMergeTableDialogOpen(false)}>Batal</Button>
                                <Button onClick={handleMergeTable} disabled={!mergeSourceTable || !reservationForm.watch('table')}>Gabungkan</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                    <div className="flex gap-2">
                        <Button variant="ghost" type="button" onClick={() => setIsReservationFormOpen(false)}>Batal</Button>
                        <Button type="submit" form="reservation-form">Simpan Reservasi</Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {tables.map((table) => {
          const order = orders.find((o) => (o.table === table.name || o.mergedWith?.includes(table.name)) && o.status !== "closed");
          const isMergedSource = orders.some(o => o.mergedWith?.includes(table.name));
          
          if (isMergedSource) return null;

          const status = order?.status; // 'open', 'reserved', or undefined

          return (
            <button
              key={table.id}
              onClick={() => openOrderForTable(table.name)}
              className={cn(
                "p-4 rounded-lg border-2 flex flex-col items-center justify-center aspect-square transition-all relative",
                status === 'open' && "bg-primary/20 border-primary text-primary",
                status === 'reserved' && "bg-accent/20 border-accent text-accent",
                !status && "bg-card hover:border-primary/50"
              )}
            >
              {order?.mergedWith && order.mergedWith.length > 0 && (
                <Badge variant="secondary" className="absolute top-2 right-2">
                  <Merge className="w-3 h-3 mr-1" />
                  {order.mergedWith.length + 1}
                </Badge>
              )}
               {status === 'reserved' && (
                <Badge variant="secondary" className="absolute top-2 left-2 bg-accent/80 text-accent-foreground">
                  <CalendarClock className="w-3 h-3 mr-1" />
                  Reservasi
                </Badge>
              )}
              <Utensils className="h-8 w-8 mb-2" />
              <span className="font-bold font-headline text-lg">{table.name}</span>
               {status === 'reserved' && <span className="text-xs text-accent-foreground">{order.customer.name}</span>}
            </button>
          );
        })}
      </div>

      <Dialog open={isOrderFormOpen} onOpenChange={setIsOrderFormOpen}>
        <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
          <DialogHeader className="flex-row items-center justify-between pr-6">
            <DialogTitle className="font-headline">{editingOrder?.status === 'reserved' ? `Mulai Pesanan untuk ${selectedTable}` : (editingOrder ? `Edit Pesanan untuk ${selectedTable}`: `Pesanan Baru untuk ${selectedTable}`)}</DialogTitle>
            {editingOrder && editingOrder.status === 'open' && (
                <Dialog open={isMoveTableDialogOpen} onOpenChange={setIsMoveTableDialogOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="sm">
                            <Move className="mr-2 h-4 w-4"/> Pindah Meja
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Pindah Meja</DialogTitle>
                        </DialogHeader>
                        <div className="py-4">
                            <Label htmlFor="target-table">Pilih Meja Tujuan</Label>
                            <Select onValueChange={setMoveTargetTable}>
                                <SelectTrigger id="target-table">
                                    <SelectValue placeholder="Pilih meja..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {tables
                                        .filter(t => !orders.some(o => o.table === t.name && o.status !== 'closed') && t.name !== editingOrder?.table)
                                        .map(t => (
                                        <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <DialogFooter>
                            <Button variant="ghost" onClick={() => setIsMoveTableDialogOpen(false)}>Batal</Button>
                            <Button onClick={handleMoveTable} disabled={!moveTargetTable}>Pindahkan</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 overflow-hidden flex-1">
            <div className="flex flex-col space-y-4 overflow-y-auto pr-4">
                <h3 className="font-semibold font-headline text-lg border-b pb-2">Detail Pelanggan</h3>
                 <Form {...orderForm}>
                    <form id="order-form" onSubmit={orderForm.handleSubmit(onOrderSubmit)} className="space-y-4">
                        <FormField control={orderForm.control} name="customerName" render={({ field }) => (
                            <FormItem><FormLabel>Nama Pelanggan</FormLabel><FormControl><Input {...field} placeholder="Masukkan nama pelanggan" /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={orderForm.control} name="customerPhone" render={({ field }) => (
                            <FormItem><FormLabel>Nomor Telepon</FormLabel><FormControl><Input {...field} placeholder="Wajib untuk pelanggan baru" /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={orderForm.control} name="customerLocation" render={({ field }) => (
                            <FormItem><FormLabel>Lokasi (Kota/Area)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={orderForm.control} name="customerType" render={({ field }) => (
                            <FormItem><FormLabel>Tipe Pelanggan</FormLabel>
                            <FormControl><RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex gap-4">
                                <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="new" /></FormControl><FormLabel className="font-normal">Baru</FormLabel></FormItem>
                                <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="repeat" /></FormControl><FormLabel className="font-normal">Berulang</FormLabel></FormItem>
                            </RadioGroup></FormControl>
                            <FormMessage /></FormItem>
                        )}/>
                         <FormField control={orderForm.control} name="notes" render={({ field }) => (
                            <FormItem><FormLabel>Catatan (Opsional)</FormLabel><FormControl><Textarea {...field} placeholder="Cth: Alergi kacang, ekstra pedas" /></FormControl><FormMessage /></FormItem>
                        )}/>
                    </form>
                </Form>
                 <div className="pt-4 border-t">
                    <h3 className="font-semibold font-headline text-lg">Ringkasan Pesanan</h3>
                     {editingOrder?.notes && (
                        <div className="text-sm text-muted-foreground p-2 bg-secondary rounded-md my-2">
                           <strong>Catatan:</strong> {editingOrder.notes}
                        </div>
                    )}
                    <div className="space-y-2 mt-2 max-h-48 overflow-y-auto pr-2">
                       {currentOrderItems.map(item => {
                           const menuItem = menuItemsData.find(m => m.id === item.menuItemId);
                           return (
                               <div key={item.menuItemId} className="flex justify-between items-center text-sm">
                                   <span>{menuItem?.name} x {item.quantity}</span>
                                   <div className="flex items-center gap-2">
                                     <span>Rp{(item.price * item.quantity).toLocaleString('id-ID')}</span>
                                     <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveItem(item.menuItemId)}><Trash className="h-3 w-3 text-destructive" /></Button>
                                   </div>
                               </div>
                           )
                       })}
                       {currentOrderItems.length === 0 && <p className="text-sm text-muted-foreground">Belum ada item yang ditambahkan.</p>}
                    </div>
                     <div className="font-bold text-lg mt-4 flex justify-between border-t pt-2">
                        <span>Total:</span>
                        <span>Rp{calculateTotal().toLocaleString('id-ID')}</span>
                    </div>
                 </div>
            </div>
            <div className="flex flex-col">
              <h3 className="font-semibold font-headline text-lg border-b pb-2">Menu</h3>
              <div className="overflow-y-auto flex-1 mt-2 pr-1">
                 {menuItemsData.map(item => (
                     <div key={item.id} className="flex justify-between items-center p-2 rounded-md hover:bg-secondary">
                         <div>
                             <p className="font-medium">{item.name}</p>
                             <p className="text-sm text-muted-foreground">Rp{item.price.toLocaleString('id-ID')}</p>
                         </div>
                         <div className="flex items-center gap-2">
                            {item.availability === 'sold-out' ? (
                              <Badge variant="destructive">Habis</Badge>
                            ) : (
                              <Button size="sm" variant="outline" onClick={() => handleAddItem(item.id)}>
                                  <PlusCircle className="h-4 w-4 mr-2"/> Tambah
                              </Button>
                            )}
                         </div>
                     </div>
                 ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setIsOrderFormOpen(false)}>Batal</Button>
            <Button type="submit" form="order-form">{editingOrder?.status === 'reserved' ? 'Mulai Pesanan' : (editingOrder ? 'Perbarui Pesanan' : 'Buat Pesanan')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

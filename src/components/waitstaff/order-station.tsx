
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
  DialogDescription,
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
import { PlusCircle, Trash, Utensils, Move, Merge, CalendarClock, List, ShoppingCart, Users, PercentCircle, PackageOpen } from "lucide-react";
import type { Order, MenuItem, OrderItem, TableData } from "@/lib/data";
import { dataManager } from "@/lib/data";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";


const orderFormSchema = z.object({
  table: z.string().min(1),
  pax: z.coerce.number().int().positive("Pax must be a positive number."),
  customerName: z.string().min(1, "Customer name is required."),
  customerPhone: z.string().optional(),
  customerType: z.enum(["new", "repeat"]),
  customerLocation: z.string().optional(),
  notes: z.string().optional(),
}).refine(data => data.customerType === 'new' ? (data.customerPhone && data.customerPhone.length > 0) : true, {
  message: "Phone number is required for new customers.",
  path: ["customerPhone"],
});

const reservationFormSchema = z.object({
    tables: z.array(z.string()).nonempty({ message: "Please select at least one table." }),
    customerName: z.string().min(1, "Customer name is required."),
    pax: z.coerce.number().int().positive("Pax must be a positive number."),
    reservationTime: z.string().min(1, "Reservation time is required."),
    notes: z.string().optional(),
});

const addExtraTableSchema = z.object({
  tableName: z.string().min(1, "Table name is required."),
});

type OrderFormValues = z.infer<typeof orderFormSchema>;
type ReservationFormValues = z.infer<typeof reservationFormSchema>;
type AddExtraTableFormValues = z.infer<typeof addExtraTableSchema>;

const TAX_RATE = 0.10; // 10%

const isDiscountActive = (item: MenuItem) => {
    if (!item.discount) return false;
    const now = new Date();
    const { startDate, endDate } = item.discount;
    if (startDate && endDate) {
        return now >= startDate && now <= endDate;
    }
    return true; // No date range means discount is always active
}

export default function OrderStation() {
  const [orders, setOrders] = useState<Order[]>(dataManager.orders);
  const [menuItemsData, setMenuItemsData] = useState<MenuItem[]>(dataManager.menuItems);
  const [tables, setTables] = useState<TableData[]>(dataManager.tables);
  const [isOrderFormOpen, setIsOrderFormOpen] = useState(false);
  const [isReservationFormOpen, setIsReservationFormOpen] = useState(false);
  const [isAddExtraTableFormOpen, setIsAddExtraTableFormOpen] = useState(false);
  const [isMoveTableDialogOpen, setIsMoveTableDialogOpen] = useState(false);
  const [isMergeTableDialogOpen, setIsMergeTableDialogOpen] = useState(false);
  const [moveTargetTable, setMoveTargetTable] = useState('');
  const [mergeSourceTables, setMergeSourceTables] = useState<string[]>([]);
  const [mergeDestTable, setMergeDestTable] = useState('');
  const [currentOrderItems, setCurrentOrderItems] = useState<OrderItem[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const { toast } = useToast();

  const orderForm = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
        pax: 1,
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
          tables: [],
          customerName: "",
          pax: 1,
          reservationTime: "",
          notes: "",
      }
  });

  const addExtraTableForm = useForm<AddExtraTableFormValues>({
    resolver: zodResolver(addExtraTableSchema),
    defaultValues: { tableName: "" },
  });
  
  const refreshStateFromDataManager = () => {
    setOrders([...dataManager.orders]);
    setMenuItemsData([...dataManager.menuItems]);
    setTables([...dataManager.tables]);
  }

  const openOrderForm = (orderToEdit: Order | null, tableName: string) => {
    setSelectedTable(tableName);
    if (orderToEdit) {
        setEditingOrder(orderToEdit);
        orderForm.reset({
            table: orderToEdit.table,
            pax: orderToEdit.pax,
            customerName: orderToEdit.customer.name,
            customerPhone: orderToEdit.customer.phone || '',
            customerLocation: orderToEdit.customer.location || '',
            customerType: orderToEdit.customer.type || 'new',
            notes: orderToEdit.notes || '',
        });
        setCurrentOrderItems(orderToEdit.items);
    } else {
        setEditingOrder(null);
        orderForm.reset({
            table: tableName,
            pax: 1,
            customerName: "",
            customerPhone: "",
            customerLocation: "Takeaway",
            customerType: "new",
            notes: "",
        });
        setCurrentOrderItems([]);
    }
    setIsOrderFormOpen(true);
  }

  const openOrderForTable = (tableName: string) => {
    const existingOrder = dataManager.orders.find(o => o.table === tableName && o.status !== 'closed');
    openOrderForm(existingOrder, tableName);
  };
  
  const openTakeawayOrder = (order: Order) => {
      openOrderForm(order, order.table);
  }

  const openNewTakeawayOrder = () => {
      const takeawayOrderCount = orders.filter(o => o.table.startsWith("Takeaway") && o.status !== 'closed').length;
      const newTableName = `Takeaway ${takeawayOrderCount + 1}`;
      openOrderForm(null, newTableName);
  }
  
  const handleAddItem = (menuItemId: string) => {
    const item = menuItemsData.find(m => m.id === menuItemId);
    if (!item || item.availability === 'sold-out') {
      toast({ title: "Item not available", description: `${item?.name || 'Item'} is currently sold out.`, variant: "destructive" });
      return;
    }

    const discountActive = isDiscountActive(item);
    const originalPrice = item.price;
    const discountPercentage = discountActive ? (item.discount?.percentage ?? 0) : 0;
    const priceAfterDiscount = originalPrice * (1 - discountPercentage / 100);
    const discountAmount = originalPrice - priceAfterDiscount;


    setCurrentOrderItems(prev => {
        const existing = prev.find(i => i.menuItemId === menuItemId);
        if (existing) {
            return prev.map(i => i.menuItemId === menuItemId ? {...i, quantity: i.quantity + 1} : i);
        }
        return [...prev, { 
            menuItemId, 
            quantity: 1, 
            price: priceAfterDiscount,
            originalPrice: originalPrice,
            discountAmount: discountAmount
        }];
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

  const calculateTotals = () => {
    const subtotal = currentOrderItems.reduce((acc, item) => acc + item.originalPrice * item.quantity, 0);
    const totalDiscount = currentOrderItems.reduce((acc, item) => acc + item.discountAmount * item.quantity, 0);
    const priceAfterDiscount = subtotal - totalDiscount;
    const tax = priceAfterDiscount * TAX_RATE;
    const total = priceAfterDiscount + tax;
    return { subtotal, totalDiscount, tax, total };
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
    const { subtotal, totalDiscount, tax, total } = calculateTotals();

    if (editingOrder) {
        const updatedOrder: Order = {
            ...editingOrder,
            pax: data.pax,
            status: 'open',
            customer: {
                name: data.customerName,
                phone: data.customerPhone || '',
                type: data.customerType,
                location: data.customerLocation || ''
            },
            items: currentOrderItems,
            subtotal,
            totalDiscount,
            tax,
            total,
            notes: data.notes,
        };
        dataManager.orders = dataManager.orders.map(o => o.id === editingOrder.id ? updatedOrder : o);
        toast({ title: "Success", description: "Order updated successfully." });
    } else {
        const newOrder: Order = {
            id: `ORD-${dataManager.orderCounter}`,
            table: data.table,
            pax: data.pax,
            customer: {
                name: data.customerName,
                phone: data.customerPhone || '',
                type: data.customerType,
                location: data.customerLocation || ''
            },
            items: currentOrderItems,
            status: 'open',
            subtotal,
            totalDiscount,
            tax,
            total,
            createdAt: new Date(),
            notes: data.notes,
        };
        dataManager.orders.push(newOrder);
        dataManager.orderCounter++;
        toast({ title: "Success", description: "New order created." });
    }
    
    refreshStateFromDataManager();
    setIsOrderFormOpen(false);
    setEditingOrder(null);
  };
  
  const onReservationSubmit = (data: ReservationFormValues) => {
    const mainTable = data.tables[0];
    const mergedTables = data.tables.slice(1);

    const newReservation: Order = {
        id: `RES-${dataManager.orderCounter}`,
        table: mainTable,
        pax: data.pax,
        customer: { name: data.customerName },
        items: [],
        status: 'reserved',
        subtotal: 0,
        tax: 0,
        total: 0,
        totalDiscount: 0,
        createdAt: new Date(),
        reservationTime: data.reservationTime,
        notes: data.notes,
        mergedWith: mergedTables.length > 0 ? mergedTables : undefined,
    };
    dataManager.orders.push(newReservation);
    dataManager.orderCounter++;
    toast({ title: "Success", description: `Table(s) ${data.tables.join(', ')} reserved for ${data.customerName}.` });
    
    refreshStateFromDataManager();
    setIsReservationFormOpen(false);
  }

  const onAddExtraTableSubmit = (data: AddExtraTableFormValues) => {
    const newTable: TableData = {
      id: `table-extra-${Date.now()}`,
      name: data.tableName,
      type: "extra",
    };
    dataManager.tables.push(newTable);
    toast({ title: "Success", description: `Extra table "${data.tableName}" added.` });
    refreshStateFromDataManager();
    setIsAddExtraTableFormOpen(false);
    addExtraTableForm.reset();
  };

  const handleDeleteExtraTable = (tableId: string) => {
    dataManager.tables = dataManager.tables.filter(t => t.id !== tableId);
    toast({ title: "Success", description: "Extra table removed." });
    refreshStateFromDataManager();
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

    if (mergeSourceTables.length === 0) {
        toast({ title: "Error", description: "Please select at least one source table.", variant: "destructive" });
        return;
    }

    // Update destination order
    const existingMerged = destOrder.mergedWith || [];
    destOrder.mergedWith = [...new Set([...existingMerged, ...mergeSourceTables])];

    toast({ title: "Success", description: `Table(s) ${mergeSourceTables.join(', ')} merged into ${mergeDestTable}` });
    
    refreshStateFromDataManager();
    setIsMergeTableDialogOpen(false);
    setMergeSourceTables([]);
    setMergeDestTable('');
  }

  const activeTakeawayOrders = orders.filter(o => o.table.startsWith('Takeaway') && o.status !== 'closed');
  const standardTables = tables.filter(t => t.type === 'standard');
  const extraTables = tables.filter(t => t.type === 'extra');
  
  return (
    <>
      <div className="flex justify-end gap-2 md:gap-4 mb-4">
        <Dialog open={isMergeTableDialogOpen} onOpenChange={(isOpen) => {
            setIsMergeTableDialogOpen(isOpen);
            if (!isOpen) {
                setMergeSourceTables([]);
                setMergeDestTable('');
            }
        }}>
            <DialogTrigger asChild>
                <Button variant="outline">
                    <Merge className="mr-2 h-4 w-4"/> Gabung Meja
                </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Gabung Meja</DialogTitle>
                <DialogDescription>Gabungkan beberapa meja kosong menjadi satu pesanan.</DialogDescription>
              </DialogHeader>
              <div className="py-4 space-y-4">
                <div>
                  <Label htmlFor="merge-dest-table">Meja Tujuan (Harus ada pesanan/reservasi)</Label>
                   <Select onValueChange={setMergeDestTable} value={mergeDestTable}>
                    <SelectTrigger id="merge-dest-table"><SelectValue placeholder="Pilih meja tujuan..." /></SelectTrigger>
                    <SelectContent>
                      {orders.filter(o => o.status !== 'closed' && !o.table.startsWith('Takeaway')).map(o => <SelectItem key={o.id} value={o.table}>{o.table} ({o.customer.name})</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Meja Sumber (Hanya meja kosong)</Label>
                  <ScrollArea className="h-40 rounded-md border p-2">
                    <div className="space-y-2">
                     {tables
                        .filter(t => !t.name.startsWith('Takeaway') && !orders.some(o => (o.table === t.name || (o.mergedWith && o.mergedWith.includes(t.name))) && o.status !== 'closed') && t.name !== mergeDestTable)
                        .map(t => (
                            <div key={t.id} className="flex items-center space-x-2">
                                <Checkbox 
                                    id={`merge-${t.id}`} 
                                    checked={mergeSourceTables.includes(t.name)}
                                    onCheckedChange={(checked) => {
                                        setMergeSourceTables(prev => 
                                            checked 
                                                ? [...prev, t.name] 
                                                : prev.filter(name => name !== t.name)
                                        );
                                    }}
                                />
                                <label htmlFor={`merge-${t.id}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                    {t.name}
                                </label>
                            </div>
                        ))}
                    </div>
                  </ScrollArea>
                </div>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setIsMergeTableDialogOpen(false)}>Batal</Button>
                <Button onClick={handleMergeTable} disabled={mergeSourceTables.length === 0 || !mergeDestTable}>Gabungkan</Button>
              </DialogFooter>
            </DialogContent>
        </Dialog>
         <Button onClick={openNewTakeawayOrder} variant="outline">
            <PackageOpen className="mr-2 h-4 w-4"/> Pesanan Bawa Pulang
        </Button>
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
                        <FormField control={reservationForm.control} name="customerName" render={({ field }) => (
                            <FormItem><FormLabel>Nama Pelanggan</FormLabel><FormControl><Input {...field} placeholder="Masukkan nama pelanggan" /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <div className="grid grid-cols-2 gap-4">
                            <FormField control={reservationForm.control} name="pax" render={({ field }) => (
                                <FormItem><FormLabel>Jumlah Pax</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                            )}/>
                             <FormField control={reservationForm.control} name="reservationTime" render={({ field }) => (
                                <FormItem><FormLabel>Waktu</FormLabel><FormControl><Input type="time" {...field} /></FormControl><FormMessage /></FormItem>
                            )}/>
                        </div>
                        <FormField control={reservationForm.control} name="tables" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Pilih Meja</FormLabel>
                                <ScrollArea className="h-40 rounded-md border p-2">
                                    {tables
                                        .filter(t => !t.name.startsWith('Takeaway') && !orders.some(o => (o.table === t.name || (o.mergedWith && o.mergedWith.includes(t.name))) && o.status !== 'closed'))
                                        .map(t => (
                                        <div key={t.id} className="flex items-center space-x-2 my-2">
                                            <Checkbox
                                                id={`res-${t.id}`}
                                                checked={field.value?.includes(t.name)}
                                                onCheckedChange={(checked) => {
                                                    return checked
                                                    ? field.onChange([...(field.value || []), t.name])
                                                    : field.onChange(field.value?.filter((value) => value !== t.name))
                                                }}
                                            />
                                            <label htmlFor={`res-${t.id}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                                {t.name}
                                            </label>
                                        </div>
                                    ))}
                                </ScrollArea>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={reservationForm.control} name="notes" render={({ field }) => (
                            <FormItem><FormLabel>Catatan (Opsional)</FormLabel><FormControl><Textarea {...field} placeholder="Cth: Kursi bayi, dekat jendela" /></FormControl><FormMessage /></FormItem>
                        )}/>
                    </form>
                </Form>
                 <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => setIsReservationFormOpen(false)}>Batal</Button>
                    <Button type="submit" form="reservation-form">Simpan Reservasi</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
      </div>

       <Card className="mb-6">
        <CardHeader>
          <CardTitle>Pesanan Bawa Pulang</CardTitle>
          <CardDescription>
            {activeTakeawayOrders.length > 0
              ? `${activeTakeawayOrders.length} pesanan aktif`
              : "Tidak ada pesanan bawa pulang yang aktif saat ini."}
          </CardDescription>
        </CardHeader>
        {activeTakeawayOrders.length > 0 && (
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {activeTakeawayOrders.map((order) => (
                <button
                  key={order.id}
                  onClick={() => openTakeawayOrder(order)}
                  className="p-4 rounded-lg border-2 flex flex-col items-center justify-center aspect-square transition-all bg-primary/20 border-primary text-primary"
                >
                  <PackageOpen className="h-6 w-6 md:h-8 md:w-8 mb-2" />
                  <span className="font-bold font-headline text-base md:text-lg text-center">{order.table}</span>
                  <span className="text-xs text-center">{order.customer.name}</span>
                </button>              
              ))}
            </div>
          </CardContent>
        )}
      </Card>
      
      <Card className="mb-6">
        <CardHeader>
            <CardTitle>Meja Standar</CardTitle>
            <CardDescription>Daftar meja tetap di restoran.</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {standardTables.map((table) => {
                    const order = orders.find((o) => (o.table === table.name || o.mergedWith?.includes(table.name)) && o.status !== "closed");
                    const isMergedSource = orders.some(o => o.mergedWith?.includes(table.name));
                    
                    if (isMergedSource) return null;

                    const status = order?.status; // 'open', 'reserved', or undefined
                    
                    let tableDisplayName = table.name;
                    if (order?.mergedWith && order.mergedWith.length > 0) {
                        const allTables = [table.name, ...order.mergedWith];
                        tableDisplayName = allTables.map((name, index) => {
                            if (index === 0) return name;
                            const match = name.match(/\d+/);
                            return match ? `& ${match[0]}`: `& ${name}`;
                        }).join(' ');
                    }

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
                            <Badge variant="secondary" className="absolute top-2 left-2 bg-accent/80 text-accent-foreground flex items-center gap-1">
                            <CalendarClock className="w-3 h-3" />
                            <span className='text-accent'>{order.reservationTime}</span>
                            </Badge>
                        )}
                        <Utensils className="h-6 w-6 md:h-8 md:w-8 mb-2" />
                        <span className="font-bold font-headline text-base md:text-lg text-center">{tableDisplayName}</span>
                        {status === 'open' && <span className="text-xs text-center flex items-center gap-1"><Users className="w-3 h-3"/>{order.pax} orang</span>}
                        {status === 'reserved' && <span className="text-xs text-center text-accent">{order.customer.name} ({order.pax} pax)</span>}
                        </button>
                    );
                })}
            </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row justify-between items-center">
            <div>
                <CardTitle>Meja Tambahan</CardTitle>
                <CardDescription>Meja temporer yang dibuat sesuai kebutuhan.</CardDescription>
            </div>
            <Dialog open={isAddExtraTableFormOpen} onOpenChange={setIsAddExtraTableFormOpen}>
                <DialogTrigger asChild>
                    <Button variant="outline"><PlusCircle className="mr-2 h-4 w-4"/> Tambah Meja</Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader><DialogTitle>Tambah Meja Tambahan</DialogTitle></DialogHeader>
                    <Form {...addExtraTableForm}>
                    <form id="add-extra-table-form" onSubmit={addExtraTableForm.handleSubmit(onAddExtraTableSubmit)} className="space-y-4 py-4">
                        <FormField
                            control={addExtraTableForm.control}
                            name="tableName"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Nama Meja</FormLabel>
                                <FormControl><Input {...field} placeholder="Cth: Teras 1, Sofa Pojok" /></FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                    </form>
                    </Form>
                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => setIsAddExtraTableFormOpen(false)}>Batal</Button>
                        <Button type="submit" form="add-extra-table-form">Simpan</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </CardHeader>
        <CardContent>
            {extraTables.length > 0 ? (
                 <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {extraTables.map((table) => {
                        const order = orders.find((o) => o.table === table.name && o.status !== "closed");
                        const status = order?.status;
                        return (
                            <div key={table.id} className="relative group">
                                <button
                                    onClick={() => openOrderForTable(table.name)}
                                    className={cn(
                                        "p-4 w-full rounded-lg border-2 flex flex-col items-center justify-center aspect-square transition-all",
                                        status === 'open' && "bg-primary/20 border-primary text-primary",
                                        !status && "bg-card hover:border-primary/50"
                                    )}
                                >
                                    <Utensils className="h-6 w-6 md:h-8 md:w-8 mb-2" />
                                    <span className="font-bold font-headline text-base md:text-lg text-center">{table.name}</span>
                                    {status === 'open' && <span className="text-xs text-center flex items-center gap-1"><Users className="w-3 h-3"/>{order.pax} orang</span>}
                                </button>
                                {!status && (
                                     <Button
                                        variant="destructive"
                                        size="icon"
                                        className="absolute -top-2 -right-2 h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                        onClick={() => handleDeleteExtraTable(table.id)}
                                    >
                                        <Trash className="h-3 w-3" />
                                    </Button>
                                )}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <p className="text-sm text-muted-foreground text-center">Belum ada meja tambahan.</p>
            )}
        </CardContent>
      </Card>


      <Dialog open={isOrderFormOpen} onOpenChange={setIsOrderFormOpen}>
        <DialogContent className="max-w-4xl h-full md:h-[90vh] flex flex-col">
          <DialogHeader className="flex-row items-center justify-between pr-6">
            <DialogTitle className="font-headline">{editingOrder?.status === 'reserved' ? `Mulai Pesanan untuk ${selectedTable}` : (editingOrder ? `Edit Pesanan untuk ${selectedTable}`: `Pesanan Baru untuk ${selectedTable}`)}</DialogTitle>
            {editingOrder && editingOrder.status === 'open' && (
                <Dialog open={isMoveTableDialogOpen} onOpenChange={setIsMoveTableDialogOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="sm" disabled={!!editingOrder.mergedWith?.length || editingOrder.table.startsWith('Takeaway')}>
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
                                        .filter(t => !t.name.startsWith('Takeaway') && !orders.some(o => o.table === t.name && o.status !== 'closed') && t.name !== editingOrder?.table)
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
          <div className="grid md:grid-cols-2 gap-8 overflow-y-auto flex-1">
            {/* Customer Details Form */}
            <ScrollArea className="pr-4">
                <h3 className="font-semibold font-headline text-lg border-b pb-2">Detail Pelanggan</h3>
                 <Form {...orderForm}>
                    <form id="order-form" onSubmit={orderForm.handleSubmit(onOrderSubmit)} className="space-y-4 mt-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField control={orderForm.control} name="customerName" render={({ field }) => (
                                <FormItem><FormLabel>Nama Pelanggan</FormLabel><FormControl><Input {...field} placeholder="Masukkan nama pelanggan" /></FormControl><FormMessage /></FormItem>
                            )}/>
                             <FormField control={orderForm.control} name="pax" render={({ field }) => (
                                <FormItem><FormLabel>Jumlah Pax</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                            )}/>
                        </div>
                        <FormField control={orderForm.control} name="customerPhone" render={({ field }) => (
                            <FormItem><FormLabel>Nomor Telepon</FormLabel><FormControl><Input {...field} value={field.value ?? ''} placeholder="Wajib untuk pelanggan baru" /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={orderForm.control} name="customerLocation" render={({ field }) => (
                            <FormItem><FormLabel>Lokasi (Kota/Area)</FormLabel><FormControl><Input {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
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
                            <FormItem><FormLabel>Catatan Pesanan (Opsional)</FormLabel><FormControl><Textarea {...field} value={field.value ?? ''} placeholder="Cth: Alergi kacang, ekstra pedas" /></FormControl><FormMessage /></FormItem>
                        )}/>
                    </form>
                </Form>
            </ScrollArea>
            
            {/* Menu and Order Summary Section */}
            <div className="flex flex-col">
                {/* Desktop View: Menu and Summary side-by-side (implicitly handled by grid) */}
                {/* Mobile View: Tabs */}
                <Tabs defaultValue="menu" className="flex flex-col flex-1 overflow-hidden md:hidden">
                    <TabsList className="w-full">
                        <TabsTrigger value="menu" className="flex-1"><List className="mr-2"/>Menu</TabsTrigger>
                        <TabsTrigger value="summary" className="flex-1"><ShoppingCart className="mr-2"/>Pesanan ({currentOrderItems.reduce((acc, item) => acc + item.quantity, 0)})</TabsTrigger>
                    </TabsList>
                    <TabsContent value="menu" className="flex-1 overflow-y-auto mt-2">
                      <MenuItemsList menuItems={menuItemsData} onAddItem={handleAddItem} />
                    </TabsContent>
                    <TabsContent value="summary" className="flex-1 flex flex-col overflow-y-auto mt-2">
                       <OrderSummary 
                         editingOrder={editingOrder} 
                         orderItems={currentOrderItems} 
                         menuItems={menuItemsData}
                         onAddItem={handleAddItem}
                         onRemoveItem={handleRemoveItem}
                         subtotal={calculateTotals().subtotal}
                         totalDiscount={calculateTotals().totalDiscount}
                         tax={calculateTotals().tax}
                         total={calculateTotals().total}
                       />
                    </TabsContent>
                </Tabs>
                
                {/* Desktop View */}
                <div className="hidden md:flex flex-col flex-1 overflow-hidden space-y-4">
                  <div className="border-b pb-2">
                    <h3 className="font-semibold font-headline text-lg">Menu</h3>
                  </div>
                  <ScrollArea className="flex-1">
                    <MenuItemsList menuItems={menuItemsData} onAddItem={handleAddItem} />
                  </ScrollArea>
                  <div className="pt-4 border-t">
                     <OrderSummary 
                         editingOrder={editingOrder} 
                         orderItems={currentOrderItems} 
                         menuItems={menuItemsData}
                         onAddItem={handleAddItem}
                         onRemoveItem={handleRemoveItem}
                         subtotal={calculateTotals().subtotal}
                         totalDiscount={calculateTotals().totalDiscount}
                         tax={calculateTotals().tax}
                         total={calculateTotals().total}
                       />
                  </div>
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


// Extracted Menu List Component
const MenuItemsList = ({ menuItems, onAddItem }: { menuItems: MenuItem[], onAddItem: (id: string) => void}) => {
    
    return (
        <div className="pr-2">
            {menuItems.map(item => {
                const discountActive = isDiscountActive(item);
                const priceAfterDiscount = discountActive ? item.price * (1 - (item.discount?.percentage ?? 0) / 100) : item.price;
                return (
                    <div key={item.id} className="flex justify-between items-center p-2 rounded-md hover:bg-secondary">
                        <div>
                            <p className="font-medium">{item.name}</p>
                            <div className="flex items-center gap-2">
                               {discountActive && (
                                 <p className="text-sm text-muted-foreground line-through">
                                    Rp{item.price.toLocaleString('id-ID')}
                                 </p>
                               )}
                               <p className={cn("text-sm", discountActive ? "text-primary font-semibold" : "text-muted-foreground")}>
                                    Rp{priceAfterDiscount.toLocaleString('id-ID')}
                               </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            {item.availability === 'sold-out' ? (
                                <Badge variant="destructive">Habis</Badge>
                            ) : (
                                <Button size="sm" variant="outline" onClick={() => onAddItem(item.id)}>
                                    <PlusCircle className="h-4 w-4 md:mr-2"/> <span className="hidden md:inline">Tambah</span>
                                </Button>
                            )}
                        </div>
                    </div>
                )
            })}
        </div>
    );
}

// Extracted Order Summary Component
const OrderSummary = ({ editingOrder, orderItems, menuItems, onAddItem, onRemoveItem, subtotal, totalDiscount, tax, total }: {
  editingOrder: Order | null,
  orderItems: OrderItem[],
  menuItems: MenuItem[],
  onAddItem: (id: string) => void,
  onRemoveItem: (id: string) => void,
  subtotal: number,
  totalDiscount: number,
  tax: number,
  total: number
}) => {
    // This is a trick to re-assign the function inside the component scope
    const setLocalCurrentOrderItems = (items: OrderItem[] | ((prev: OrderItem[]) => OrderItem[])) => {
        if (typeof items === 'function') {
            setCurrentOrderItems(items(orderItems));
        } else {
            setCurrentOrderItems(items);
        }
    };

    return (
        <div className="flex-1 flex flex-col pr-2">
            <h3 className="font-semibold font-headline text-lg">Ringkasan Pesanan</h3>
            {editingOrder?.notes && (
            <div className="text-sm text-muted-foreground p-2 bg-secondary rounded-md my-2">
                <strong>Catatan Reservasi:</strong> {editingOrder.notes}
            </div>
            )}
            <ScrollArea className="flex-1">
            <div className="space-y-2 mt-2">
                {orderItems.map(item => {
                    const menuItem = menuItems.find(m => m.id === item.menuItemId);
                    return (
                        <div key={item.menuItemId} className="flex justify-between items-center text-sm p-2 rounded-md hover:bg-secondary/50">
                            <div>
                                <p>{menuItem?.name} x {item.quantity}</p>
                                {item.discountAmount > 0 && (
                                    <p className="text-xs text-primary flex items-center gap-1">
                                    <PercentCircle className="w-3 h-3"/> Diskon: Rp{(item.discountAmount * item.quantity).toLocaleString('id-ID')}
                                    </p>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                            <div className="text-right">
                                {item.discountAmount > 0 && (
                                    <p className="text-xs line-through text-muted-foreground">Rp{(item.originalPrice * item.quantity).toLocaleString('id-ID')}</p>
                                )}
                                <p>Rp{(item.price * item.quantity).toLocaleString('id-ID')}</p>
                            </div>
                            <div className="flex flex-col">
                                <button onClick={() => onAddItem(item.menuItemId)} className="h-5 w-5 flex items-center justify-center text-xs border rounded-full hover:bg-primary/20">+</button>
                                <button onClick={() => onRemoveItem(item.menuItemId)} className="h-5 w-5 flex items-center justify-center text-xs border rounded-full hover:bg-destructive/20">-</button>
                            </div>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                                // This will remove all quantities of the item
                                setLocalCurrentOrderItems(orderItems.filter(i => i.menuItemId !== item.menuItemId));
                            }}>
                                <Trash className="h-3 w-3 text-destructive" />
                            </Button>
                            </div>
                        </div>
                    )
                })}
                {orderItems.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Belum ada item.</p>}
            </div>
            </ScrollArea>
            <div className="text-sm mt-4 space-y-1 border-t pt-2">
                <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>Rp{subtotal.toLocaleString('id-ID')}</span>
                </div>
                {totalDiscount > 0 && (
                    <div className="flex justify-between text-primary">
                        <span>Total Diskon:</span>
                        <span>- Rp{totalDiscount.toLocaleString('id-ID')}</span>
                    </div>
                )}
                <div className="flex justify-between">
                    <span>Pajak (10%):</span>
                    <span>Rp{tax.toLocaleString('id-ID')}</span>
                </div>
                <div className="font-bold text-lg flex justify-between">
                    <span>Total:</span>
                    <span>Rp{total.toLocaleString('id-ID')}</span>
                </div>
            </div>
        </div>
    )
};

// Add this function to the component scope to avoid passing it as a prop
let setCurrentOrderItems: React.Dispatch<React.SetStateAction<OrderItem[]>> = () => {};

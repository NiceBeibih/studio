

"use client";

import { useState, useEffect } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusCircle, Trash, Utensils, Move, Merge, CalendarClock, PackageOpen, List, ShoppingCart, Users, Check, Clock } from "lucide-react";
import type { Order, TableData, OrderItemStatus } from "@/lib/data";
import { dataManager } from "@/lib/data";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import OrderFormDialog from "../shared/order-form-dialog";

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

type ReservationFormValues = z.infer<typeof reservationFormSchema>;
type AddExtraTableFormValues = z.infer<typeof addExtraTableSchema>;

const getKitchenStatusBadge = (items: { status: OrderItemStatus }[]) => {
    if (!items || items.length === 0) return null;

    const completedCount = items.filter(i => i.status === 'completed').length;
    const totalCount = items.length;

    if (completedCount === totalCount) {
        return <Badge variant="default" className="bg-green-600 absolute -top-2 -right-2 text-xs p-1 h-auto"><Check className="w-3 h-3"/></Badge>;
    }
    
    if (completedCount > 0) {
        return <Badge variant="secondary" className="absolute -top-2 -right-2 text-xs p-1 h-auto"><Clock className="w-3 h-3 mr-1"/>{completedCount}/{totalCount}</Badge>
    }

    return null;
}


export default function OrderStation() {
  const [orders, setOrders] = useState<Order[]>(dataManager.orders);
  const [tables, setTables] = useState<TableData[]>(dataManager.tables);
  const [isOrderFormOpen, setIsOrderFormOpen] = useState(false);
  const [isReservationFormOpen, setIsReservationFormOpen] = useState(false);
  const [isAddExtraTableFormOpen, setIsAddExtraTableFormOpen] = useState(false);
  const [isMoveTableDialogOpen, setIsMoveTableDialogOpen] = useState(false);
  const [isMergeTableDialogOpen, setIsMergeTableDialogOpen] = useState(false);
  const [moveTargetTable, setMoveTargetTable] = useState('');
  const [mergeSourceTables, setMergeSourceTables] = useState<string[]>([]);
  const [mergeDestTable, setMergeDestTable] = useState('');
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const { toast } = useToast();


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
    setTables([...dataManager.tables]);
  }

  useEffect(() => {
    refreshStateFromDataManager();
    const intervalId = setInterval(refreshStateFromDataManager, 1000);
    return () => clearInterval(intervalId);
  }, []);
  

  const openOrderForm = (orderToEdit: Order | null, tableName: string) => {
    setSelectedTable(tableName);
    setEditingOrder(orderToEdit);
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
  
  const onReservationSubmit = (data: ReservationFormValues) => {
    const mainTable = data.tables[0];
    const mergedTables = data.tables.slice(1);
    const username = localStorage.getItem("username") || "unknown";

    const newReservation: Order = {
        id: `RES-${dataManager.orderCounter}`,
        table: mainTable,
        pax: data.pax,
        customer: { name: data.customerName },
        items: [],
        status: 'reserved',
        kitchenStatus: 'pending',
        subtotal: 0,
        tax: 0,
        total: 0,
        totalDiscount: 0,
        createdBy: username,
        createdAt: new Date(),
        updatedAt: new Date(),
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
                <Button variant="outline" size="sm" className="md:w-auto w-10 p-0 md:px-4 md:py-2">
                    <Merge className="h-4 w-4 md:mr-2"/>
                    <span className="hidden md:inline">Gabung Meja</span>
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
         <Button onClick={openNewTakeawayOrder} variant="outline" size="sm" className="md:w-auto w-10 p-0 md:px-4 md:py-2">
            <PackageOpen className="h-4 w-4 md:mr-2"/>
            <span className="hidden md:inline">Bawa Pulang</span>
        </Button>
        <Dialog open={isReservationFormOpen} onOpenChange={setIsReservationFormOpen}>
            <DialogTrigger asChild>
                <Button size="sm" className="md:w-auto w-10 p-0 md:px-4 md:py-2">
                    <CalendarClock className="h-4 w-4 md:mr-2"/>
                    <span className="hidden md:inline">Reservasi</span>
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader><DialogTitle>Buat Reservasi Baru</DialogTitle></DialogHeader>
                <form id="reservation-form" onSubmit={reservationForm.handleSubmit(onReservationSubmit)} className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <Input {...reservationForm.register("customerName")} placeholder="Nama Pelanggan" />
                      {reservationForm.formState.errors.customerName && <p className="text-destructive text-sm">{reservationForm.formState.errors.customerName.message}</p>}

                      <Input type="number" {...reservationForm.register("pax")} placeholder="Jumlah Pax" />
                      {reservationForm.formState.errors.pax && <p className="text-destructive text-sm">{reservationForm.formState.errors.pax.message}</p>}
                    </div>

                    <Input type="time" {...reservationForm.register("reservationTime")} />
                    {reservationForm.formState.errors.reservationTime && <p className="text-destructive text-sm">{reservationForm.formState.errors.reservationTime.message}</p>}

                    <Label>Pilih Meja</Label>
                    <ScrollArea className="h-40 rounded-md border p-2">
                        {tables
                            .filter(t => !t.name.startsWith('Takeaway') && !orders.some(o => (o.table === t.name || (o.mergedWith && o.mergedWith.includes(t.name))) && o.status !== 'closed'))
                            .map(t => (
                            <div key={t.id} className="flex items-center space-x-2 my-2">
                                <Checkbox
                                    id={`res-${t.id}`}
                                    {...reservationForm.register("tables")}
                                    value={t.name}
                                />
                                <label htmlFor={`res-${t.id}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                    {t.name}
                                </label>
                            </div>
                        ))}
                    </ScrollArea>
                    {reservationForm.formState.errors.tables && <p className="text-destructive text-sm">{reservationForm.formState.errors.tables.message}</p>}
                    
                    <Input {...reservationForm.register("notes")} placeholder="Catatan (Opsional)" />
                    
                </form>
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
                <div key={order.id} className="relative">
                  <button
                    onClick={() => openTakeawayOrder(order)}
                    className="p-4 w-full h-full rounded-lg border-2 flex flex-col items-center justify-center aspect-square transition-all bg-primary/20 border-primary text-primary"
                  >
                    <PackageOpen className="h-6 w-6 md:h-8 md:w-8 mb-2" />
                    <span className="font-bold font-headline text-base md:text-lg text-center">{order.table}</span>
                    <span className="text-xs text-center">{order.customer.name}</span>
                  </button>              
                  {getKitchenStatusBadge(order.items)}
                </div>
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
                        <div key={table.id} className="relative">
                            <button
                            onClick={() => openOrderForTable(table.name)}
                            className={cn(
                                "p-4 w-full h-full rounded-lg border-2 flex flex-col items-center justify-center aspect-square transition-all",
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
                             {status === 'open' && getKitchenStatusBadge(order!.items)}
                        </div>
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
                    <form id="add-extra-table-form" onSubmit={addExtraTableForm.handleSubmit(onAddExtraTableSubmit)} className="space-y-4 py-4">
                        <Input {...addExtraTableForm.register("tableName")} placeholder="Cth: Teras 1, Sofa Pojok" />
                        {addExtraTableForm.formState.errors.tableName && <p className="text-destructive text-sm">{addExtraTableForm.formState.errors.tableName.message}</p>}
                    </form>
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
                                {status === 'open' && getKitchenStatusBadge(order!.items)}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <p className="text-sm text-muted-foreground text-center">Belum ada meja tambahan.</p>
            )}
        </CardContent>
      </Card>


    <Dialog open={isMoveTableDialogOpen} onOpenChange={setIsMoveTableDialogOpen}>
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
    {isOrderFormOpen && (
        <OrderFormDialog 
            isOpen={isOrderFormOpen}
            onOpenChange={setIsOrderFormOpen}
            orderToEdit={editingOrder}
            tableName={selectedTable}
            onOrderUpdate={() => {
                refreshStateFromDataManager();
                setEditingOrder(null);
                setSelectedTable(null);
            }}
        />
    )}
    </>
  );
}


    

    


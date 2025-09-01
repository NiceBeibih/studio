
"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from 'date-fns';
import { PlusCircle, Trash, Pencil, Calendar as CalendarIcon, UserPlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { dataManager, type Order, type MenuItem, type OrderItem } from "@/lib/data";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Calendar } from "../ui/calendar";
import { cn } from "@/lib/utils";

const reservationFormSchema = z.object({
    id: z.string().optional(),
    customerName: z.string().min(1, "Nama pelanggan wajib diisi."),
    customerPhone: z.string().optional(),
    pax: z.coerce.number().int().positive("Jumlah pax harus lebih dari 0."),
    reservationDate: z.date({ required_error: "Tanggal reservasi wajib diisi."}),
    reservationTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Format waktu tidak valid (HH:MM)."),
    items: z.array(z.object({
        menuItemId: z.string(),
        quantity: z.coerce.number().int().positive(),
    })).optional(),
});

type ReservationFormValues = z.infer<typeof reservationFormSchema>;

const isDiscountActive = (item: MenuItem) => {
    if (!item.discount) return false;
    const now = new Date();
    const { startDate, endDate } = item.discount;
    if (startDate && endDate) {
        return now >= startDate && now <= endDate;
    }
    return true;
}

export default function ReservationManager() {
    const [reservations, setReservations] = useState<Order[]>([]);
    const [menuItems, setMenuItems] = useState<MenuItem[]>(dataManager.menuItems);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingReservation, setEditingReservation] = useState<Order | null>(null);
    const { toast } = useToast();

    const form = useForm<ReservationFormValues>({
        resolver: zodResolver(reservationFormSchema),
        defaultValues: {
            customerName: "",
            customerPhone: "",
            pax: 1,
            reservationTime: "12:00",
            items: [],
        },
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "items",
    });

    useEffect(() => {
        refreshState();
    }, []);

    const refreshState = () => {
        const sortedReservations = dataManager.orders
            .filter(o => o.status === 'reserved' && o.reservationDateTime)
            .sort((a, b) => a.reservationDateTime!.getTime() - b.reservationDateTime!.getTime());
        setReservations(sortedReservations);
    };

    const handleOpenForm = (reservation: Order | null = null) => {
        setEditingReservation(reservation);
        if (reservation) {
            form.reset({
                id: reservation.id,
                customerName: reservation.customer.name,
                customerPhone: reservation.customer.phone,
                pax: reservation.pax,
                reservationDate: reservation.reservationDateTime,
                reservationTime: reservation.reservationDateTime ? format(reservation.reservationDateTime, "HH:mm") : "12:00",
                items: reservation.items.map(item => ({ menuItemId: item.menuItemId, quantity: item.quantity })),
            });
        } else {
            form.reset({
                customerName: "",
                customerPhone: "",
                pax: 1,
                reservationDate: new Date(),
                reservationTime: "12:00",
                items: [],
            });
        }
        setIsFormOpen(true);
    };

    const onSubmit = (data: ReservationFormValues) => {
        const [hours, minutes] = data.reservationTime.split(':').map(Number);
        const reservationDateTime = new Date(data.reservationDate);
        reservationDateTime.setHours(hours, minutes, 0, 0);

        const orderedItems: OrderItem[] = (data.items || []).map(item => {
            const menuItem = menuItems.find(m => m.id === item.menuItemId);
            if (!menuItem) throw new Error("Menu item not found");
            
            const discountActive = isDiscountActive(menuItem);
            const originalPrice = menuItem.price;
            const discountPercentage = discountActive ? (menuItem.discount?.percentage ?? 0) : 0;
            const priceAfterDiscount = originalPrice * (1 - discountPercentage / 100);
            const discountAmount = originalPrice - priceAfterDiscount;

            return {
                menuItemId: item.menuItemId,
                quantity: item.quantity,
                price: priceAfterDiscount,
                originalPrice: originalPrice,
                discountAmount: discountAmount
            };
        });

        const newReservation: Partial<Order> = {
            table: 'Unassigned',
            pax: data.pax,
            customer: { name: data.customerName, phone: data.customerPhone },
            items: orderedItems,
            status: 'reserved',
            createdAt: new Date(),
            reservationDateTime: reservationDateTime,
            // Totals will be calculated when assigned to a table, or can be pre-calculated here if needed
            subtotal: 0,
            tax: 0,
            total: 0,
            totalDiscount: 0,
        };

        if (editingReservation) {
            dataManager.orders = dataManager.orders.map(o => o.id === editingReservation.id ? { ...o, ...newReservation } as Order : o);
            toast({ title: "Sukses", description: "Reservasi berhasil diperbarui." });
        } else {
            newReservation.id = `RES-${dataManager.orderCounter++}`;
            dataManager.orders.push(newReservation as Order);
            toast({ title: "Sukses", description: "Reservasi baru berhasil dibuat." });
        }
        
        refreshState();
        setIsFormOpen(false);
    };
    
    const handleDelete = (id: string) => {
      dataManager.orders = dataManager.orders.filter(o => o.id !== id);
      toast({ title: "Sukses", description: "Reservasi telah dihapus." });
      refreshState();
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Daftar Reservasi</CardTitle>
                            <CardDescription>Semua reservasi yang akan datang dan yang sudah lewat.</CardDescription>
                        </div>
                        <Button onClick={() => handleOpenForm()}>
                            <UserPlus className="mr-2 h-4 w-4" /> Buat Reservasi Baru
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Tanggal & Waktu</TableHead>
                                <TableHead>Nama Pelanggan</TableHead>
                                <TableHead>Pax</TableHead>
                                <TableHead>No. Telepon</TableHead>
                                <TableHead>Pesanan</TableHead>
                                <TableHead className="text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {reservations.map(res => (
                                <TableRow key={res.id}>
                                    <TableCell className="font-medium">{format(res.reservationDateTime!, 'dd MMM yyyy, HH:mm')}</TableCell>
                                    <TableCell>{res.customer.name}</TableCell>
                                    <TableCell>{res.pax}</TableCell>
                                    <TableCell>{res.customer.phone || '-'}</TableCell>
                                    <TableCell>{res.items.length > 0 ? `${res.items.length} item` : '-'}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="icon" onClick={() => handleOpenForm(res)}>
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" onClick={() => handleDelete(res.id)}>
                                            <Trash className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                <DialogContent className="max-w-3xl h-[90vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle>{editingReservation ? 'Edit' : 'Buat'} Reservasi</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 overflow-y-auto pr-2 space-y-4 py-4">
                            <div className="grid grid-cols-2 gap-4">
                               <FormField control={form.control} name="customerName" render={({ field }) => (
                                    <FormItem><FormLabel>Nama Pelanggan</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                                <FormField control={form.control} name="customerPhone" render={({ field }) => (
                                    <FormItem><FormLabel>No. Telepon</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <FormField control={form.control} name="pax" render={({ field }) => (
                                    <FormItem><FormLabel>Jumlah Pax</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                                <FormField control={form.control} name="reservationDate" render={({ field }) => (
                                    <FormItem className="flex flex-col pt-2"><FormLabel>Tanggal</FormLabel>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                        <FormControl>
                                            <Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                            {field.value ? format(field.value, "PPP") : <span>Pilih tanggal</span>}
                                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                            </Button>
                                        </FormControl>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="start">
                                            <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus/>
                                        </PopoverContent>
                                    </Popover>
                                    <FormMessage /></FormItem>
                                )}/>
                                <FormField control={form.control} name="reservationTime" render={({ field }) => (
                                    <FormItem><FormLabel>Waktu</FormLabel><FormControl><Input type="time" {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                            </div>
                            
                            <div>
                                <FormLabel>Pesanan Menu (Opsional)</FormLabel>
                                <div className="mt-2 space-y-2">
                                     {fields.map((field, index) => {
                                        const selectedItem = menuItems.find(m => m.id === form.watch(`items.${index}.menuItemId`));
                                        return (
                                        <div key={field.id} className="flex items-center gap-2">
                                            <FormField control={form.control} name={`items.${index}.menuItemId`} render={({ field }) => (
                                                <FormItem className="flex-1">
                                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                        <FormControl><SelectTrigger><SelectValue placeholder="Pilih menu..." /></SelectTrigger></FormControl>
                                                        <SelectContent>
                                                            {menuItems.map(m => <SelectItem key={m.id} value={m.id} disabled={m.availability === 'sold-out'}>{m.name}</SelectItem>)}
                                                        </SelectContent>
                                                    </Select>
                                                </FormItem>
                                            )}/>
                                            <FormField control={form.control} name={`items.${index}.quantity`} render={({ field }) => (
                                                <FormItem><FormControl><Input type="number" className="w-20" {...field} /></FormControl></FormItem>
                                            )}/>
                                            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}><Trash2 className="h-4 w-4 text-destructive"/></Button>
                                        </div>
                                        );
                                     })}
                                </div>
                                <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => append({ menuItemId: '', quantity: 1 })}>
                                    <PlusCircle className="mr-2 h-4 w-4" /> Tambah Item
                                </Button>
                            </div>
                        </form>
                    </Form>
                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => setIsFormOpen(false)}>Batal</Button>
                        <Button type="submit" form="reservation-form" onClick={form.handleSubmit(onSubmit)}>Simpan</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

// Dummy SelectContent for use inside FormField
const SelectContent = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof ScrollArea>>(({ children, ...props }, ref) => {
  return (
    <PopoverContent>
      <ScrollArea {...props}>{children}</ScrollArea>
    </PopoverContent>
  );
});

// Dummy SelectTrigger
const SelectTrigger = React.forwardRef<HTMLButtonElement, React.ComponentProps<typeof Button>>(({ children, ...props }, ref) => {
  return (
    <Button ref={ref} {...props}>{children}</Button>
  );
});

// Dummy SelectValue
const SelectValue = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
const SelectItem = ({ children, ...props }: { children?: React.ReactNode, value: string, disabled?: boolean}) => <div {...props}>{children}</div>;
SelectContent.displayName = "SelectContent";
SelectTrigger.displayName = "SelectTrigger";

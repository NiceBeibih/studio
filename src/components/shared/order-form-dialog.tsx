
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
import { PlusCircle, Trash, List, ShoppingCart, PercentCircle } from "lucide-react";
import type { Order, MenuItem, OrderItem } from "@/lib/data";
import { dataManager } from "@/lib/data";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";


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

type OrderFormValues = z.infer<typeof orderFormSchema>;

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

interface OrderFormDialogProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    orderToEdit: Order | null;
    tableName: string | null;
    onOrderUpdate: () => void;
}

export default function OrderFormDialog({ isOpen, onOpenChange, orderToEdit, tableName, onOrderUpdate }: OrderFormDialogProps) {
  const [menuItemsData, setMenuItemsData] = useState<MenuItem[]>(dataManager.menuItems);
  const [currentOrderItems, setCurrentOrderItems] = useState<OrderItem[]>([]);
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

  useEffect(() => {
    // This effect syncs the form when an order is passed to be edited.
    if (isOpen && (orderToEdit || tableName)) {
        if (orderToEdit) {
            orderForm.reset({
                table: orderToEdit.table,
                pax: orderToEdit.pax,
                customerName: orderToEdit.customer.name,
                customerPhone: orderToEdit.customer.phone || '',
                customerLocation: orderToEdit.customer.location || '',
                customerType: orderToET.customer.type || 'new',
                notes: orderToEdit.notes || '',
            });
            setCurrentOrderItems(orderToEdit.items);
        } else {
             orderForm.reset({
                table: tableName!,
                pax: 1,
                customerName: "",
                customerPhone: "",
                customerLocation: tableName?.startsWith("Takeaway") ? "Takeaway" : "",
                customerType: "new",
                notes: "",
            });
            setCurrentOrderItems([]);
        }
    }
  }, [isOpen, orderToEdit, tableName, orderForm]);

  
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

    if (orderToEdit) {
        const updatedOrder: Order = {
            ...orderToEdit,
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
        dataManager.orders = dataManager.orders.map(o => o.id === orderToEdit.id ? updatedOrder : o);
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
    
    onOrderUpdate();
    onOpenChange(false);
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-4xl h-full md:h-[90vh] flex flex-col">
        <DialogHeader>
        <DialogTitle className="font-headline">{orderToEdit?.status === 'reserved' ? `Mulai Pesanan untuk ${orderToEdit.table}` : (orderToEdit ? `Edit Pesanan untuk ${orderToEdit.table}`: `Pesanan Baru untuk ${tableName}`)}</DialogTitle>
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
                        editingOrder={orderToEdit} 
                        orderItems={currentOrderItems} 
                        menuItems={menuItemsData}
                        onAddItem={handleAddItem}
                        onRemoveItem={handleRemoveItem}
                        setCurrentOrderItems={setCurrentOrderItems}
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
                        editingOrder={orderToEdit} 
                        orderItems={currentOrderItems} 
                        menuItems={menuItemsData}
                        onAddItem={handleAddItem}
                        onRemoveItem={handleRemoveItem}
                        setCurrentOrderItems={setCurrentOrderItems}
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
        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
        <Button type="submit" form="order-form">{orderToEdit?.status === 'reserved' ? 'Mulai Pesanan' : (orderToEdit ? 'Perbarui Pesanan' : 'Buat Pesanan')}</Button>
        </DialogFooter>
    </DialogContent>
    </Dialog>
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
const OrderSummary = ({ editingOrder, orderItems, menuItems, onAddItem, onRemoveItem, setCurrentOrderItems, subtotal, totalDiscount, tax, total }: {
  editingOrder: Order | null,
  orderItems: OrderItem[],
  menuItems: MenuItem[],
  onAddItem: (id: string) => void,
  onRemoveItem: (id: string) => void,
  setCurrentOrderItems: React.Dispatch<React.SetStateAction<OrderItem[]>>,
  subtotal: number,
  totalDiscount: number,
  tax: number,
  total: number
}) => {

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
                                setCurrentOrderItems(orderItems.filter(i => i.menuItemId !== item.menuItemId));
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

    
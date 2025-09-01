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
  DialogFooter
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PlusCircle, Trash, Utensils } from "lucide-react";
import type { Order, MenuItem, OrderItem } from "@/lib/data";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

const orderFormSchema = z.object({
  table: z.string().min(1),
  customerPhone: z.string().min(1, "Phone number is required."),
  customerType: z.enum(["new", "repeat"]),
  customerLocation: z.string().min(1, "Location is required."),
});

type OrderFormValues = z.infer<typeof orderFormSchema>;

const tableNumbers = Array.from({ length: 12 }, (_, i) => `Table ${i + 1}`);

export default function OrderStation({
  initialOrders,
  menuItems,
}: {
  initialOrders: Order[];
  menuItems: MenuItem[];
}) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [isOrderFormOpen, setIsOrderFormOpen] = useState(false);
  const [currentOrderItems, setCurrentOrderItems] = useState<OrderItem[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
        customerType: "new",
    },
  });

  const openOrderForTable = (table: string) => {
    const existingOrder = orders.find(o => o.table === table && o.status === 'open');
    if (existingOrder) {
        // For simplicity, we just view it. A real app would allow editing.
        alert(`Table ${table} already has an open order.`)
    } else {
        setSelectedTable(table);
        form.reset({
            table: table,
            customerPhone: "",
            customerLocation: "",
            customerType: "new"
        });
        setCurrentOrderItems([]);
        setIsOrderFormOpen(true);
    }
  };

  const handleAddItem = (menuItemId: string) => {
    const item = menuItems.find(m => m.id === menuItemId);
    if (!item) return;

    setCurrentOrderItems(prev => {
        const existing = prev.find(i => i.menuItemId === menuItemId);
        if (existing) {
            return prev.map(i => i.menuItemId === menuItemId ? {...i, quantity: i.quantity + 1} : i);
        }
        return [...prev, { menuItemId, quantity: 1, price: item.price }];
    });
  };

  const handleRemoveItem = (menuItemId: string) => {
     setCurrentOrderItems(prev => prev.filter(i => i.menuItemId !== menuItemId));
  }

  const calculateTotal = () => {
    return currentOrderItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  }

  const onOrderSubmit = (data: OrderFormValues) => {
    if (currentOrderItems.length === 0) {
        alert("Please add at least one item to the order.");
        return;
    }

    const newOrder: Order = {
        id: `ORD${Date.now()}`,
        table: data.table,
        customer: {
            phone: data.customerPhone,
            type: data.customerType,
            location: data.customerLocation
        },
        items: currentOrderItems,
        status: 'open',
        total: calculateTotal(),
        createdAt: new Date(),
    };

    setOrders(prev => [...prev, newOrder]);
    setIsOrderFormOpen(false);
  };
  
  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {tableNumbers.map((table) => {
          const isActive = orders.some((o) => o.table === table && o.status === "open");
          return (
            <button
              key={table}
              onClick={() => openOrderForTable(table)}
              className={cn(
                "p-4 rounded-lg border-2 flex flex-col items-center justify-center aspect-square transition-all",
                isActive
                  ? "bg-primary/20 border-primary text-primary"
                  : "bg-card hover:border-primary/50"
              )}
            >
              <Utensils className="h-8 w-8 mb-2" />
              <span className="font-bold font-headline text-lg">{table}</span>
            </button>
          );
        })}
      </div>

      <Dialog open={isOrderFormOpen} onOpenChange={setIsOrderFormOpen}>
        <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="font-headline">New Order for {selectedTable}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 overflow-hidden flex-1">
            <div className="flex flex-col space-y-4">
                <h3 className="font-semibold font-headline text-lg border-b pb-2">Customer Details</h3>
                 <Form {...form}>
                    <form id="order-form" onSubmit={form.handleSubmit(onOrderSubmit)} className="space-y-4">
                        <FormField control={form.control} name="customerPhone" render={({ field }) => (
                            <FormItem><FormLabel>Phone Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name="customerLocation" render={({ field }) => (
                            <FormItem><FormLabel>Location (City/Area)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name="customerType" render={({ field }) => (
                            <FormItem><FormLabel>Customer Type</FormLabel>
                            <FormControl><RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex gap-4">
                                <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="new" /></FormControl><FormLabel className="font-normal">New</FormLabel></FormItem>
                                <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="repeat" /></FormControl><FormLabel className="font-normal">Repeat</FormLabel></FormItem>
                            </RadioGroup></FormControl>
                            <FormMessage /></FormItem>
                        )}/>
                    </form>
                </Form>
                 <div className="pt-4 border-t">
                    <h3 className="font-semibold font-headline text-lg">Order Summary</h3>
                    <div className="space-y-2 mt-2 max-h-48 overflow-y-auto pr-2">
                       {currentOrderItems.map(item => {
                           const menuItem = menuItems.find(m => m.id === item.menuItemId);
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
                       {currentOrderItems.length === 0 && <p className="text-sm text-muted-foreground">No items added yet.</p>}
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
                 {menuItems.map(item => (
                     <div key={item.id} className="flex justify-between items-center p-2 rounded-md hover:bg-secondary">
                         <div>
                             <p className="font-medium">{item.name}</p>
                             <p className="text-sm text-muted-foreground">Rp{item.price.toLocaleString('id-ID')}</p>
                         </div>
                         <Button size="sm" variant="outline" onClick={() => handleAddItem(item.id)}>
                            <PlusCircle className="h-4 w-4 mr-2"/> Add
                         </Button>
                     </div>
                 ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setIsOrderFormOpen(false)}>Cancel</Button>
            <Button type="submit" form="order-form">Create Order</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

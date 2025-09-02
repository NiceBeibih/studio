

"use client";

import React, { useState, useEffect, useMemo } from "react";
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
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PlusCircle, Trash, List, ShoppingCart, PercentCircle, CookingPot, Minus, Plus, User, Coffee, Pizza, Salad } from "lucide-react";
import type { Order, MenuItem, OrderItem, SteakMenuItem, CookingLevel, StandardMenuItem, SideDish, KitchenStatus, AvailableSteak } from "@/lib/data";
import { dataManager } from "@/lib/data";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "../ui/checkbox";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../ui/accordion";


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

const steakCustomizationSchema = z.object({
    cookingLevel: z.enum(["rare", "medium-rare", "medium", "medium-well", "well-done"]),
    sideDishes: z.array(z.string()),
    steakStockId: z.string().min(1, "Please select an available steak piece."),
    notes: z.string().optional(),
});

type SteakCustomizationValues = z.infer<typeof steakCustomizationSchema>;
type OrderFormValues = z.infer<typeof orderFormSchema>;
const TAX_RATE = 0.10;

const isDiscountActive = (item: MenuItem) => {
    if (!item.discount) return false;
    const now = new Date();
    const { startDate, endDate } = item.discount;
    if (startDate && endDate) {
        return now >= startDate && now <= endDate;
    }
    return true; 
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
  const [steakSideDishes] = useState<SideDish[]>(dataManager.steakSideDishes);
  const [currentOrderItems, setCurrentOrderItems] = useState<OrderItem[]>([]);
  const [isSteakModalOpen, setIsSteakModalOpen] = useState(false);
  const [selectedSteak, setSelectedSteak] = useState<SteakMenuItem | null>(null);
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

  const steakForm = useForm<SteakCustomizationValues>();

  useEffect(() => {
    if (isOpen && (orderToEdit || tableName)) {
        if (orderToEdit) {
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
    // Refresh menu data when dialog opens
    setMenuItemsData([...dataManager.menuItems]);
  }, [isOpen, orderToEdit, tableName, orderForm]);

  
  const handleAddOrIncrementItem = (menuItem: MenuItem) => {
    if (menuItem.availability === 'sold-out' || (menuItem.itemType === 'steak' && (!menuItem.availableStock || menuItem.availableStock.length === 0))) {
      toast({ title: "Item not available", description: `${menuItem.name} is currently sold out.`, variant: "destructive" });
      return;
    }
    
    if (menuItem.itemType === 'steak') {
      setSelectedSteak(menuItem);
      steakForm.reset({
          cookingLevel: 'medium',
          sideDishes: [],
          notes: '',
          steakStockId: undefined,
      });
      setIsSteakModalOpen(true);
      return;
    }

    const existingItem = currentOrderItems.find(i => i.menuItemId === menuItem.id && !i.cookingLevel); 
    if (existingItem) {
      setCurrentOrderItems(prev => prev.map(i => i.id === existingItem.id ? { ...i, quantity: i.quantity + 1, status: 'pending', completedQuantities: [], completedQuantity: 0 } : i));
    } else {
      const discountActive = isDiscountActive(menuItem);
      const originalPrice = (menuItem as StandardMenuItem).price;
      const discountPercentage = discountActive ? ((menuItem as StandardMenuItem).discount?.percentage ?? 0) : 0;
      const priceAfterDiscount = originalPrice * (1 - discountPercentage / 100);
      const discountAmount = originalPrice - priceAfterDiscount;

      const newOrderItem: OrderItem = {
        id: `orditem-${Date.now()}`,
        menuItemId: menuItem.id,
        quantity: 1,
        price: priceAfterDiscount,
        originalPrice,
        discountAmount,
        status: 'pending',
        completedQuantity: 0,
        completedQuantities: [],
      };
      setCurrentOrderItems(prev => [...prev, newOrderItem]);
    }
  };

  const handleDecrementItem = (itemId: string) => {
     setCurrentOrderItems(prev => {
        const existing = prev.find(i => i.id === itemId);
        if (existing && existing.quantity > 1) {
            return prev.map(i => i.id === itemId ? {...i, quantity: i.quantity - 1, status: 'pending', completedQuantities: [], completedQuantity: 0} : i);
        }
        return prev.filter(i => i.id !== itemId);
     });
  }

  const handleRemoveItem = (itemId: string) => {
      setCurrentOrderItems(prev => prev.filter(i => i.id !== itemId));
  }

  const handleSteakSubmit = (data: SteakCustomizationValues) => {
    if (!selectedSteak || !data.steakStockId) return;

    const chosenStock = selectedSteak.availableStock?.find(s => s.id === data.steakStockId);
    if (!chosenStock) {
        toast({ title: "Error", description: "Selected steak piece is not available.", variant: "destructive"});
        return;
    }

    const weightValue = chosenStock.weightKg;
    let originalPrice = 0;

    if (selectedSteak.pricingMethod === 'per_kg') {
      originalPrice = (selectedSteak.pricePerKg || 0) * weightValue;
    } else {
      originalPrice = selectedSteak.price || 0;
    }
    
    const discountActive = isDiscountActive(selectedSteak);
    const discountPercentage = discountActive ? (selectedSteak.discount?.percentage ?? 0) : 0;
    const priceAfterDiscount = originalPrice * (1 - discountPercentage / 100);
    const discountAmount = originalPrice - priceAfterDiscount;


    const newSteakOrderItem: OrderItem = {
      id: `orditem-${Date.now()}`,
      menuItemId: selectedSteak.id,
      quantity: 1,
      price: priceAfterDiscount,
      originalPrice: originalPrice,
      discountAmount: discountAmount,
      cookingLevel: data.cookingLevel,
      sideDishes: data.sideDishes,
      weightKg: weightValue,
      notes: data.notes,
      steakStockId: data.steakStockId,
      status: 'pending',
      completedQuantity: 0,
      completedQuantities: [],
    };

    setCurrentOrderItems(prev => [...prev, newSteakOrderItem]);
    setIsSteakModalOpen(false);
    setSelectedSteak(null);
  };

  const calculateTotals = () => {
    const subtotal = currentOrderItems.reduce((acc, item) => acc + item.originalPrice * item.quantity, 0);
    const totalDiscount = currentOrderItems.reduce((acc, item) => acc + item.discountAmount * item.quantity, 0);
    const priceAfterDiscount = subtotal - totalDiscount;
    const tax = priceAfterDiscount * TAX_RATE;
    const total = priceAfterDiscount + tax;
    return { subtotal, totalDiscount, tax, total };
  }

    const getKitchenStatus = (items: OrderItem[]): KitchenStatus => {
        if (items.length === 0) return 'pending';

        const allCompleted = items.every(item => item.completedQuantity === item.quantity);
        if (allCompleted) return 'ready';
        
        const anyStarted = items.some(item => item.completedQuantity > 0);
        if (anyStarted) return 'in-progress';
        
        return 'pending';
    }


  const onOrderSubmit = (data: OrderFormValues) => {
    if (currentOrderItems.length === 0) {
        toast({ title: "Empty Order", description: "Please add at least one item to the order.", variant: "destructive" });
        return;
    }
    const { subtotal, totalDiscount, tax, total } = calculateTotals();
    const username = localStorage.getItem("username") || "unknown";

    // Update stock for steaks that were ordered
    currentOrderItems.forEach(orderItem => {
        if(orderItem.steakStockId) {
            const menuItem = dataManager.menuItems.find(mi => mi.id === orderItem.menuItemId) as SteakMenuItem;
            if(menuItem && menuItem.availableStock) {
                menuItem.availableStock = menuItem.availableStock.filter(s => s.id !== orderItem.steakStockId);
                if (menuItem.availableStock.length === 0) {
                    menuItem.availability = 'sold-out';
                }
            }
        }
    });

    if (orderToEdit) {
        // Return old steak stock before applying new one
        orderToEdit.items.forEach(oldItem => {
            if(oldItem.steakStockId) {
                const menuItem = dataManager.menuItems.find(mi => mi.id === oldItem.menuItemId) as SteakMenuItem;
                if(menuItem) {
                    if(!menuItem.availableStock) menuItem.availableStock = [];
                    // Avoid re-adding if it's in the new order too
                    if(!currentOrderItems.some(newItem => newItem.steakStockId === oldItem.steakStockId)) {
                       menuItem.availableStock.push({ id: oldItem.steakStockId, weightKg: oldItem.weightKg! });
                       menuItem.availability = 'available';
                    }
                }
            }
        });

        const updatedOrder: Order = {
            ...orderToEdit,
            pax: data.pax,
            status: 'open',
            kitchenStatus: getKitchenStatus(currentOrderItems),
            customer: { name: data.customerName, phone: data.customerPhone || '', type: data.customerType, location: data.customerLocation || '' },
            items: currentOrderItems,
            subtotal, totalDiscount, tax, total,
            notes: data.notes,
            updatedAt: new Date(),
        };
        dataManager.orders = dataManager.orders.map(o => o.id === orderToEdit.id ? updatedOrder : o);
        toast({ title: "Success", description: "Order updated successfully." });
    } else {
        const newOrder: Order = {
            id: `ORD-${dataManager.orderCounter}`,
            table: data.table,
            pax: data.pax,
            customer: { name: data.customerName, phone: data.customerPhone || '', type: data.customerType, location: data.customerLocation || '' },
            items: currentOrderItems,
            status: 'open',
            kitchenStatus: 'pending',
            subtotal, totalDiscount, tax, total,
            createdBy: username,
            createdAt: new Date(),
            updatedAt: new Date(),
            notes: data.notes,
        };
        dataManager.orders.push(newOrder);
        dataManager.orderCounter++;
        toast({ title: "Success", description: "New order created and sent to kitchen." });
    }
    
    onOrderUpdate();
    onOpenChange(false);
  };
  
  return (
    <>
    <Dialog open={isOpen && !isSteakModalOpen} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-4xl h-full md:h-[90vh] flex flex-col p-0 md:p-6">
        <DialogHeader className="p-6 pb-0 md:p-0">
        <DialogTitle className="font-headline">{orderToEdit?.status === 'reserved' ? `Mulai Pesanan untuk ${orderToEdit.table}` : (orderToEdit ? `Edit Pesanan untuk ${orderToEdit.table}`: `Pesanan Baru untuk ${tableName}`)}</DialogTitle>
        </DialogHeader>
        
        {/* Desktop Layout */}
        <div className="hidden md:grid md:grid-cols-2 gap-8 overflow-y-auto flex-1 p-1">
          <ScrollArea className="pr-4">
              <h3 className="font-semibold font-headline text-lg border-b pb-2">Detail Pelanggan</h3>
                  <Form {...orderForm}>
                  <form id="order-form-desktop" onSubmit={orderForm.handleSubmit(onOrderSubmit)} className="space-y-4 mt-4">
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
          
          <div className="flex flex-col">
              <Tabs defaultValue="menu" className="flex flex-col flex-1 overflow-hidden">
                  <TabsList className="w-full grid grid-cols-2">
                      <TabsTrigger value="menu"><List className="mr-2"/>Menu</TabsTrigger>
                      <TabsTrigger value="summary"><ShoppingCart className="mr-2"/>Pesanan ({currentOrderItems.reduce((acc, item) => acc + item.quantity, 0)})</TabsTrigger>
                  </TabsList>
                  <TabsContent value="menu" className="flex-1 overflow-y-auto mt-2">
                      <MenuItemsList menuItems={menuItemsData} onAddItem={handleAddOrIncrementItem} />
                  </TabsContent>
                  <TabsContent value="summary" className="flex-1 flex flex-col overflow-y-auto mt-2">
                      <OrderSummary 
                          orderItems={currentOrderItems} 
                          menuItems={menuItemsData}
                          onRemoveItem={handleRemoveItem}
                          onDecrementItem={handleDecrementItem}
                          onIncrementItem={handleAddOrIncrementItem}
                          subtotal={calculateTotals().subtotal}
                          totalDiscount={calculateTotals().totalDiscount}
                          tax={calculateTotals().tax}
                          total={calculateTotals().total}
                      />
                  </TabsContent>
              </Tabs>
          </div>
        </div>

        {/* Mobile Layout */}
        <div className="md:hidden flex flex-col flex-1 overflow-hidden">
          <Tabs defaultValue="customer" className="flex flex-col flex-1 overflow-hidden">
            <TabsList className="grid w-full grid-cols-3 mx-auto px-2">
              <TabsTrigger value="customer"><User className="mr-1"/>Pelanggan</TabsTrigger>
              <TabsTrigger value="menu"><List className="mr-1"/>Menu</TabsTrigger>
              <TabsTrigger value="summary"><ShoppingCart className="mr-1"/>Pesanan ({currentOrderItems.reduce((acc, item) => acc + item.quantity, 0)})</TabsTrigger>
            </TabsList>
            
            <TabsContent value="customer" className="flex-1 overflow-y-auto p-4">
               <Form {...orderForm}>
                  <form id="order-form-mobile" onSubmit={orderForm.handleSubmit(onOrderSubmit)} className="space-y-4">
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
            </TabsContent>
            
            <TabsContent value="menu" className="flex-1 overflow-y-auto p-4">
              <MenuItemsList menuItems={menuItemsData} onAddItem={handleAddOrIncrementItem} />
            </TabsContent>

            <TabsContent value="summary" className="flex-1 flex flex-col overflow-y-auto p-4">
              <OrderSummary 
                  orderItems={currentOrderItems} 
                  menuItems={menuItemsData}
                  onRemoveItem={handleRemoveItem}
                  onDecrementItem={handleDecrementItem}
                  onIncrementItem={handleAddOrIncrementItem}
                  subtotal={calculateTotals().subtotal}
                  totalDiscount={calculateTotals().totalDiscount}
                  tax={calculateTotals().tax}
                  total={calculateTotals().total}
              />
            </TabsContent>
          </Tabs>
        </div>


        <DialogFooter className="p-6 pt-2 md:p-0 md:pt-0">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button type="submit" form="order-form-desktop" className="hidden md:inline-flex" onClick={orderForm.handleSubmit(onOrderSubmit)}>{orderToEdit?.status === 'reserved' ? 'Mulai Pesanan' : (orderToEdit ? 'Perbarui Pesanan' : 'Buat Pesanan')}</Button>
          <Button type="submit" form="order-form-mobile" className="inline-flex md:hidden" onClick={orderForm.handleSubmit(onOrderSubmit)}>{orderToEdit?.status === 'reserved' ? 'Mulai Pesanan' : (orderToEdit ? 'Perbarui Pesanan' : 'Buat Pesanan')}</Button>
        </DialogFooter>
    </DialogContent>
    </Dialog>

    <Dialog open={isSteakModalOpen} onOpenChange={setIsSteakModalOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Sesuaikan Pesanan Steak</DialogTitle>
                <DialogDescription>{selectedSteak?.name}</DialogDescription>
            </DialogHeader>
            <Form {...steakForm}>
                <form id="steak-form" onSubmit={steakForm.handleSubmit(handleSteakSubmit)} className="space-y-4 py-4">
                    <FormField control={steakForm.control} name="steakStockId" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Pilih Potongan Daging</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih potongan & berat..." />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {selectedSteak?.availableStock?.map((s, i) => (
                                        <SelectItem key={s.id} value={s.id}>
                                            Potongan #{i + 1} - {s.weightKg} kg
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}/>

                    <FormField control={steakForm.control} name="cookingLevel" render={({ field }) => (
                        <FormItem><FormLabel>Tingkat Kematangan</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger>
                            <SelectValue placeholder="Pilih tingkat kematangan..." />
                        </SelectTrigger></FormControl>
                        <SelectContent>
                            <SelectItem value="rare">Rare</SelectItem>
                            <SelectItem value="medium-rare">Medium Rare</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="medium-well">Medium Well</SelectItem>
                            <SelectItem value="well-done">Well Done</SelectItem>
                        </SelectContent>
                        </Select><FormMessage />
                        </FormItem>
                    )} />

                    <FormField control={steakForm.control} name="sideDishes" render={() => (
                        <FormItem>
                            <div className="mb-4">
                                <FormLabel>Lauk Pendamping</FormLabel>
                                <FormDescription>Pilih hingga {selectedSteak?.sideDishCount} item.</FormDescription>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                            {steakSideDishes.map((item) => (
                                <FormField key={item.id} control={steakForm.control} name="sideDishes" render={({ field }) => (
                                    <FormItem key={item.id} className="flex flex-row items-start space-x-3 space-y-0">
                                    <FormControl>
                                        <Checkbox
                                            checked={field.value?.includes(item.name)}
                                            onCheckedChange={(checked) => {
                                                if (checked && field.value?.length === selectedSteak?.sideDishCount) {
                                                    toast({title: "Peringatan", description: `Anda hanya dapat memilih ${selectedSteak.sideDishCount} lauk pendamping.`, variant: "destructive"});
                                                    return;
                                                }
                                                return checked
                                                ? field.onChange([...(field.value || []), item.name])
                                                : field.onChange(field.value?.filter((value) => value !== item.name))
                                            }}
                                        />
                                    </FormControl>
                                    <FormLabel className="font-normal">{item.name}</FormLabel>
                                    </FormItem>
                                )} />
                            ))}
                            </div>
                            <FormMessage />
                        </FormItem>
                    )} />
                    
                    <FormField control={steakForm.control} name="notes" render={({ field }) => (
                        <FormItem><FormLabel>Catatan (Opsional)</FormLabel><FormControl><Textarea {...field} placeholder="Cth: Tanpa garam" /></FormControl><FormMessage /></FormItem>
                    )}/>
                </form>
            </Form>
            <DialogFooter>
                <Button variant="ghost" onClick={() => setIsSteakModalOpen(false)}>Batal</Button>
                <Button type="submit" form="steak-form">Tambahkan ke Pesanan</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
    </>
  );
}


// Extracted Menu List Component
const MenuItemsList = ({ menuItems, onAddItem }: { menuItems: MenuItem[], onAddItem: (item: MenuItem) => void}) => {
    
    const foodCategories = ["Main Course", "Appetizer", "Dessert", "Steak Premium", "Salad"];

    const { foods, drinks } = useMemo(() => {
        const foods: { [key: string]: MenuItem[] } = {};
        const drinks: { [key: string]: MenuItem[] } = {};

        menuItems.forEach(item => {
            if (foodCategories.includes(item.category)) {
                if (!foods[item.category]) {
                    foods[item.category] = [];
                }
                foods[item.category].push(item);
            } else {
                if (!drinks[item.category]) {
                    drinks[item.category] = [];
                }
                drinks[item.category].push(item);
            }
        });
        return { foods, drinks };
    }, [menuItems]);
    
    const renderCategory = (items: MenuItem[]) => (
        items.map(item => {
            let priceDisplay = '';
            let isDiscount = false;
            let originalPriceDisplay = '';

            const discountActive = isDiscountActive(item);
            const isAvailable = item.availability === 'available' && (item.itemType === 'standard' || (item.itemType === 'steak' && item.availableStock && item.availableStock.length > 0));

            if (item.itemType === 'standard') {
                const priceAfterDiscount = discountActive ? item.price * (1 - (item.discount?.percentage ?? 0) / 100) : item.price;
                priceDisplay = `Rp${priceAfterDiscount.toLocaleString('id-ID')}`;
                if (discountActive && item.discount?.percentage) {
                    isDiscount = true;
                    originalPriceDisplay = `Rp${item.price.toLocaleString('id-ID')}`;
                }
            } else if (item.itemType === 'steak') {
                if (item.pricingMethod === 'per_item') {
                    const price = item.price || 0;
                    const priceAfterDiscount = discountActive ? price * (1 - (item.discount?.percentage ?? 0) / 100) : price;
                    priceDisplay = `Rp${priceAfterDiscount.toLocaleString('id-ID')}`;
                        if (discountActive && item.discount?.percentage) {
                        isDiscount = true;
                        originalPriceDisplay = `Rp${price.toLocaleString('id-ID')}`;
                    }
                } else {
                    const pricePerKg = item.pricePerKg || 0;
                    priceDisplay = `Rp${pricePerKg.toLocaleString('id-ID')}/kg`;
                    if(discountActive && item.discount?.percentage) {
                            isDiscount = true;
                    }
                }
            }

            return (
                <div key={item.id} className="flex justify-between items-center p-2 rounded-md hover:bg-secondary">
                    <div>
                        <div className="flex items-center gap-2 font-medium">
                            <span>{item.name}</span>
                            {item.itemType === 'steak' && <Badge variant="outline">Steak ({item.availableStock?.length || 0})</Badge>}
                            {isDiscount && <Badge variant="destructive">{item.discount?.percentage}%</Badge>}
                        </div>
                        <div className="flex items-center gap-2">
                            {isDiscount && originalPriceDisplay && (
                                <p className="text-sm text-muted-foreground line-through">
                                {originalPriceDisplay}
                                </p>
                            )}
                            <div className={cn("text-sm", isDiscount ? "text-primary font-semibold" : "text-muted-foreground")}>
                                {priceDisplay}
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {!isAvailable ? (
                            <Badge variant="destructive">Habis</Badge>
                        ) : (
                            <Button size="sm" variant="outline" onClick={() => onAddItem(item)}>
                                {item.itemType === 'steak' ? <CookingPot className="h-4 w-4 md:mr-2"/> : <PlusCircle className="h-4 w-4 md:mr-2"/>}
                                <span className="hidden md:inline">{item.itemType === 'steak' ? 'Pilih' : 'Tambah'}</span>
                            </Button>
                        )}
                    </div>
                </div>
            )
        })
    );

    return (
        <div className="pr-2">
            <Tabs defaultValue="food" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="food"><Pizza className="mr-2"/>Makanan</TabsTrigger>
                    <TabsTrigger value="drinks"><Coffee className="mr-2"/>Minuman</TabsTrigger>
                </TabsList>
                <TabsContent value="food">
                    <Accordion type="multiple" className="w-full" defaultValue={Object.keys(foods)}>
                        {Object.entries(foods).map(([category, items]) => (
                            <AccordionItem value={category} key={category}>
                                <AccordionTrigger>
                                  <div className="flex items-center gap-2">
                                     {category === 'Salad' && <Salad className="w-5 h-5"/>}
                                     {category !== 'Salad' && <Pizza className="w-5 h-5"/>}
                                     {category}
                                  </div>
                                </AccordionTrigger>
                                <AccordionContent>
                                    {renderCategory(items)}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </TabsContent>
                 <TabsContent value="drinks">
                     <Accordion type="multiple" className="w-full" defaultValue={Object.keys(drinks)}>
                         {Object.entries(drinks).map(([category, items]) => (
                            <AccordionItem value={category} key={category}>
                                <AccordionTrigger>{category}</AccordionTrigger>
                                <AccordionContent>
                                    {renderCategory(items)}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </TabsContent>
            </Tabs>
        </div>
    );
}

// Extracted Order Summary Component
const OrderSummary = ({ orderItems, menuItems, onRemoveItem, onDecrementItem, onIncrementItem, subtotal, totalDiscount, tax, total }: {
  orderItems: OrderItem[],
  menuItems: MenuItem[],
  onRemoveItem: (id: string) => void,
  onDecrementItem: (id: string) => void,
  onIncrementItem: (item: MenuItem) => void,
  subtotal: number,
  totalDiscount: number,
  tax: number,
  total: number
}) => {

    return (
        <div className="flex-1 flex flex-col pr-2">
            <h3 className="font-semibold font-headline text-lg">Ringkasan Pesanan</h3>
            <ScrollArea className="flex-1">
            <div className="space-y-2 mt-2">
                {orderItems.map(item => {
                    const menuItem = menuItems.find(m => m.id === item.menuItemId);
                    const isSteak = menuItem?.itemType === 'steak';
                    
                    return (
                        <div key={item.id} className="flex justify-between items-center text-sm p-2 rounded-md hover:bg-secondary/50">
                            <div>
                                <div className="font-medium flex items-center gap-2">{menuItem?.name} {!isSteak && <span className="text-muted-foreground">x {item.quantity}</span>}</div>
                                <div className="text-xs text-muted-foreground space-y-1 mt-1">
                                  {isSteak && (
                                      <>
                                      <p>Tingkat Kematangan: <span className="font-semibold text-foreground">{item.cookingLevel}</span></p>
                                      {item.weightKg && <p>Berat: <span className="font-semibold text-foreground">{item.weightKg} kg</span></p>}
                                      {item.sideDishes && item.sideDishes.length > 0 && <p>Lauk: <span className="font-semibold text-foreground">{item.sideDishes.join(', ')}</span></p>}
                                      {item.notes && <p>Catatan: <span className="font-semibold text-foreground">{item.notes}</span></p>}
                                      </>
                                  )}
                                  {item.discountAmount > 0 && (
                                    <p className="text-xs text-primary flex items-center gap-1">
                                    <PercentCircle className="w-3 h-3"/> Diskon: Rp{(item.discountAmount * item.quantity).toLocaleString('id-ID')}
                                    </p>
                                  )}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                            <div className="text-right">
                                {item.discountAmount > 0 && (
                                    <p className="text-xs line-through text-muted-foreground">Rp{(item.originalPrice * item.quantity).toLocaleString('id-ID')}</p>
                                )}
                                <p>Rp{(item.price * item.quantity).toLocaleString('id-ID')}</p>
                            </div>
                            {!isSteak ? (
                                <div className="flex items-center border rounded-md">
                                    <button type="button" onClick={() => onDecrementItem(item.id)} className="h-6 w-6 flex items-center justify-center text-xs hover:bg-destructive/20 rounded-l-md"><Minus className="w-3 h-3"/></button>
                                    <span className="h-6 w-6 flex items-center justify-center text-xs border-x">{item.quantity}</span>
                                    <button type="button" onClick={() => onIncrementItem(menuItem!)} className="h-6 w-6 flex items-center justify-center text-xs hover:bg-primary/20 rounded-r-md"><Plus className="w-3 h-3"/></button>
                                </div>
                            ) : null }
                            <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => onRemoveItem(item.id)}>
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

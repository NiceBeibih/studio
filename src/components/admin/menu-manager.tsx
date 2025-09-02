

"use client";

import { useState }from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PlusCircle, Trash, Pencil, PercentCircle } from "lucide-react";
import { format, parseISO } from "date-fns";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { MenuItem, StandardMenuItem, SteakMenuItem } from "@/lib/data";
import { dataManager } from "@/lib/data";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { ScrollArea } from "../ui/scroll-area";
import { Separator } from "../ui/separator";

const formSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Name must be at least 2 characters."),
  category: z.string().min(2, "Category is required."),
  itemType: z.enum(["standard", "steak"]),
  
  // Standard item fields
  price: z.any().optional(),
  stock: z.any().optional(),
  
  // Shared fields
  discountPercentage: z.any().optional(),
  discountStartDate: z.string().optional().nullable(),
  discountEndDate: z.string().optional().nullable(),
  
  // Steak item fields
  variant: z.enum(["alacarte", "mukbang"]).optional(),
  pricingMethod: z.enum(["per_item", "per_kg"]).optional(),
  pricePerKg: z.any().optional(),
  sideDishCount: z.any().optional(),
}).superRefine((data, ctx) => {
    if (data.itemType === 'standard') {
        if (isNaN(parseFloat(String(data.price)))) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Price must be a number.", path: ['price'] });
        }
        if (isNaN(parseInt(String(data.stock), 10))) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Stock must be a valid number.", path: ['stock'] });
        }
    }
    if (data.itemType === 'steak') {
        if (!data.variant) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Steak variant is required.", path: ['variant'] });
        }
        if (!data.pricingMethod) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Pricing method is required.", path: ['pricingMethod'] });
        }
        if (data.pricingMethod === 'per_item' && isNaN(parseFloat(String(data.price)))) {
             ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Price must be a number.", path: ['price'] });
        }
        if (data.pricingMethod === 'per_kg' && isNaN(parseFloat(String(data.pricePerKg)))) {
             ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Price per kg must be a number.", path: ['pricePerKg'] });
        }
        if (isNaN(parseInt(String(data.sideDishCount), 10))) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Side dish count must be a number.", path: ['sideDishCount'] });
        }
    }
});


type MenuFormValues = z.infer<typeof formSchema>;

export default function MenuManager() {
  const [items, setItems] = useState<MenuItem[]>(dataManager.menuItems);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const { toast } = useToast();

  const form = useForm<MenuFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      category: "",
      itemType: "standard",
      price: 0,
      stock: 0,
      discountPercentage: "",
      discountStartDate: "",
      discountEndDate: "",
      sideDishCount: 2,
      pricePerKg: 0,
    },
  });

  const itemType = useWatch({ control: form.control, name: 'itemType' });
  const pricingMethod = useWatch({ control: form.control, name: 'pricingMethod' });

  const refreshStateFromDataManager = () => {
      setItems([...dataManager.menuItems]);
  }

  const isDiscountActive = (item: MenuItem) => {
    if (!item.discount) return false;
    const now = new Date();
    const { startDate, endDate, percentage } = item.discount;
    if (!percentage || percentage <= 0) return false;
  
    // If no dates, it's always active as long as there is a percentage
    if (!startDate && !endDate) return true;
    
    // Have to handle dates being possibly undefined
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;
  
    if (start && end) {
      // Set end date to the end of the day
      end.setHours(23, 59, 59, 999);
      return now >= start && now <= end;
    }
    if (start && !end) {
      return now >= start;
    }
    if (!start && end) {
      // Set end date to the end of the day
      end.setHours(23, 59, 59, 999);
      return now <= end;
    }
  
    return true; // Active if percentage exists but dates are partial/invalid
  };
  

  const onSubmit = (data: MenuFormValues) => {
    let newMenuItem: MenuItem;
    const id = data.id || `item-${Date.now()}`;
    const availability = editingItem ? editingItem.availability : "available";
    const hasDiscount = data.discountPercentage && parseFloat(String(data.discountPercentage)) > 0 && data.discountStartDate && data.discountEndDate;
    
    const discountPayload = hasDiscount
      ? {
          discount: {
            percentage: parseFloat(String(data.discountPercentage)),
            startDate: parseISO(data.discountStartDate!),
            endDate: parseISO(data.discountEndDate!),
          },
        }
      : {};

    if (data.itemType === 'steak') {
      newMenuItem = {
        id,
        name: data.name,
        category: data.category,
        availability,
        itemType: "steak",
        variant: data.variant!,
        pricingMethod: data.pricingMethod!,
        sideDishCount: parseInt(String(data.sideDishCount), 10),
        ...(data.pricingMethod === 'per_item' && { price: parseFloat(String(data.price)) }),
        ...(data.pricingMethod === 'per_kg' && { pricePerKg: parseFloat(String(data.pricePerKg)) }),
        ...discountPayload,
      };
    } else { // Standard item
      newMenuItem = {
        id,
        name: data.name,
        category: data.category,
        availability,
        itemType: "standard",
        price: parseFloat(String(data.price)),
        stock: parseInt(String(data.stock), 10),
        ...discountPayload,
      };
    }

    if (editingItem) {
      dataManager.menuItems = dataManager.menuItems.map((item) => (item.id === editingItem.id ? newMenuItem : item));
      toast({ title: "Success", description: "Menu item updated." });
    } else {
      dataManager.menuItems.push(newMenuItem);
      toast({ title: "Success", description: "New menu item added." });
    }
    
    refreshStateFromDataManager();
    handleCloseForm();
  };

  const handleOpenForm = (item: MenuItem | null = null) => {
    setEditingItem(item);
    if (item) {
      const baseValues = {
        id: item.id,
        name: item.name,
        category: item.category,
        itemType: item.itemType,
        discountPercentage: item.discount?.percentage ? String(item.discount.percentage) : '',
        discountStartDate: item.discount?.startDate ? format(item.discount.startDate, 'yyyy-MM-dd') : "",
        discountEndDate: item.discount?.endDate ? format(item.discount.endDate, 'yyyy-MM-dd') : "",
      };
      if (item.itemType === 'steak') {
        form.reset({
          ...baseValues,
          variant: item.variant,
          pricingMethod: item.pricingMethod,
          sideDishCount: item.sideDishCount,
          price: item.pricingMethod === 'per_item' ? item.price : 0,
          pricePerKg: item.pricingMethod === 'per_kg' ? item.pricePerKg : 0,
          stock: 0,
        });
      } else {
        form.reset({
          ...baseValues,
          price: item.price,
          stock: item.stock,
          variant: undefined, 
          pricingMethod: undefined,
          sideDishCount: 2,
          pricePerKg: 0,
        });
      }
    } else {
      form.reset({
        name: "",
        category: "",
        itemType: "standard",
        price: 0,
        stock: 0,
        discountPercentage: "",
        discountStartDate: "",
        discountEndDate: "",
        variant: undefined,
        pricingMethod: undefined,
        sideDishCount: 2,
        pricePerKg: 0,
      });
    }
    setIsFormOpen(true);
  };
  
  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingItem(null);
    form.reset();
  };

  const handleDeleteItem = (id: string) => {
    dataManager.menuItems = dataManager.menuItems.filter((item) => item.id !== id);
    refreshStateFromDataManager();
    toast({ title: "Success", description: "Menu item deleted." });
  };
  
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>Menu List</CardTitle>
                <CardDescription>Manage all standard and steak menu items.</CardDescription>
            </div>
            <Button onClick={() => handleOpenForm()}>
            <PlusCircle className="mr-2 h-4 w-4" /> Add Item
            </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Desktop View */}
        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Info</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                        <span>{item.name}</span>
                        {isDiscountActive(item) && (
                            <Badge variant="destructive" className="flex items-center gap-1">
                                <PercentCircle className="h-3 w-3"/>
                                {item.discount?.percentage}%
                            </Badge>
                        )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={item.itemType === 'steak' ? 'default' : 'secondary'}>{item.itemType}</Badge>
                  </TableCell>
                  <TableCell>
                    {item.itemType === 'standard' && `Rp${(item.price || 0).toLocaleString('id-ID')}`}
                    {item.itemType === 'steak' && item.pricingMethod === 'per_item' && `Rp${(item.price || 0).toLocaleString('id-ID')}`}
                    {item.itemType === 'steak' && item.pricingMethod === 'per_kg' && `Rp${(item.pricePerKg || 0).toLocaleString('id-ID')}/kg`}
                  </TableCell>
                  <TableCell>
                    {item.itemType === 'standard' && `Stock: ${item.stock}`}
                    {item.itemType === 'steak' && `${item.variant}, ${item.sideDishCount} side dishes`}
                  </TableCell>
                  <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleOpenForm(item)}>
                          <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteItem(item.id)}>
                          <Trash className="h-4 w-4 text-destructive" />
                      </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Mobile View */}
        <div className="block md:hidden space-y-4">
          {items.map((item) => (
            <div key={item.id} className="p-4 border rounded-lg space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-bold">{item.name}</p>
                    {isDiscountActive(item) && (
                        <Badge variant="destructive" className="flex items-center gap-1">
                            <PercentCircle className="h-3 w-3"/>
                            {item.discount?.percentage}%
                        </Badge>
                    )}
                  </div>
                  <Badge variant={item.itemType === 'steak' ? 'default' : 'secondary'}>{item.itemType}</Badge>
                </div>
                <div className="flex items-center">
                  <Button variant="ghost" size="icon" onClick={() => handleOpenForm(item)}>
                      <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDeleteItem(item.id)}>
                      <Trash className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
              <Separator />
              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Price:</span>
                  <span className="font-medium">
                    {item.itemType === 'standard' && `Rp${(item.price || 0).toLocaleString('id-ID')}`}
                    {item.itemType === 'steak' && item.pricingMethod === 'per_item' && `Rp${(item.price || 0).toLocaleString('id-ID')}`}
                    {item.itemType === 'steak' && item.pricingMethod === 'per_kg' && `Rp${(item.pricePerKg || 0).toLocaleString('id-ID')}/kg`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Info:</span>
                  <span className="font-medium text-right">
                    {item.itemType === 'standard' && `Stock: ${item.stock}`}
                    {item.itemType === 'steak' && `${item.variant}, ${item.sideDishCount} side dishes`}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[625px] h-full md:h-auto md:max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit" : "Add"} Menu Item</DialogTitle>
             <DialogDescription>Select the item type and fill in the details.</DialogDescription>
          </DialogHeader>
          <div className="flex-grow overflow-hidden">
            <ScrollArea className="h-full pr-6 -mr-6">
              <div className="pr-6">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} id="menu-item-form" className="space-y-4 py-4">
                    <FormField control={form.control} name="itemType" render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormLabel>Item Type</FormLabel>
                          <FormControl>
                            <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex space-x-4">
                              <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="standard" /></FormControl><FormLabel className="font-normal">Standard</FormLabel></FormItem>
                              <FormItem className="flex items-center space-x-2"><FormControl><RadioGroupItem value="steak" /></FormControl><FormLabel className="font-normal">Steak</FormLabel></FormItem>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="category" render={({ field }) => (
                        <FormItem><FormLabel>Category</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>

                    {itemType === 'standard' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField control={form.control} name="price" render={({ field }) => (
                            <FormItem><FormLabel>Price</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? 0} /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField control={form.control} name="stock" render={({ field }) => (
                            <FormItem><FormLabel>Stock</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? 0}/></FormControl><FormMessage /></FormItem>
                          )} />
                      </div>
                    )}

                    {itemType === 'steak' && (
                      <div className="space-y-4 pt-4 border-t">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={form.control} name="variant" render={({ field }) => (
                                <FormItem><FormLabel>Steak Variant</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger>
                                    <SelectValue placeholder="Select a variant" />
                                </SelectTrigger></FormControl>
                                <SelectContent><SelectItem value="alacarte">Ala Carte</SelectItem><SelectItem value="mukbang">Mukbang</SelectItem></SelectContent>
                                </Select><FormMessage />
                                </FormItem>
                            )} />
                            <FormField control={form.control} name="sideDishCount" render={({ field }) => (
                                <FormItem><FormLabel>Included Side Dishes</FormLabel><FormControl><Input type="number" {...field} placeholder="e.g. 2" /></FormControl><FormMessage /></FormItem>
                            )} />
                          </div>

                           <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                                <FormField control={form.control} name="pricingMethod" render={({ field }) => (
                                    <FormItem><FormLabel>Pricing Method</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger>
                                        <SelectValue placeholder="Select a pricing method" />
                                    </SelectTrigger></FormControl>
                                    <SelectContent><SelectItem value="per_item">Per Item</SelectItem><SelectItem value="per_kg">Per Kg (Premium)</SelectItem></SelectContent>
                                    </Select><FormMessage />
                                    </FormItem>
                                )} />
                                {pricingMethod === 'per_item' && (
                                    <FormField control={form.control} name="price" render={({ field }) => (
                                        <FormItem><FormLabel>Price</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? 0} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                )}
                                {pricingMethod === 'per_kg' && (
                                    <FormField control={form.control} name="pricePerKg" render={({ field }) => (
                                        <FormItem><FormLabel>Price per Kg</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? 0} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                )}
                           </div>
                      </div>
                    )}

                    <div className="space-y-4 pt-4 border-t">
                          <h4 className="font-medium">Discount (Optional)</h4>
                           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <FormField control={form.control} name="discountPercentage" render={({ field }) => (
                                  <FormItem><FormLabel>Discount (%)</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} placeholder="e.g., 10" /></FormControl><FormMessage /></FormItem>
                              )} />
                              <FormField control={form.control} name="discountStartDate" render={({ field }) => (
                                  <FormItem><FormLabel>Start Date</FormLabel><FormControl><Input type="date" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                              )} />
                              <FormField control={form.control} name="discountEndDate" render={({ field }) => (
                                  <FormItem><FormLabel>End Date</FormLabel><FormControl><Input type="date" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                              )} />
                          </div>
                      </div>
                  </form>
                </Form>
              </div>
            </ScrollArea>
          </div>
          <DialogFooter className="mt-auto pt-4 border-t">
            <Button type="button" variant="ghost" onClick={handleCloseForm}>Batal</Button>
            <Button type="submit" form="menu-item-form">Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

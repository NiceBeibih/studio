
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { CalendarIcon, PlusCircle, Trash, Pencil } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import type { MenuItem } from "@/lib/data";
import { dataManager } from "@/lib/data";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Name must be at least 2 characters."),
  category: z.string().min(2, "Category is required."),
  price: z.coerce.number().positive("Price must be a positive number."),
  stock: z.coerce.number().int().nonnegative("Stock must be a non-negative integer."),
  discountPercentage: z.coerce.number().min(0).max(100).optional().nullable(),
  discountStartDate: z.date().optional(),
  discountEndDate: z.date().optional(),
}).refine(data => {
    if (data.discountPercentage && (data.discountStartDate || data.discountEndDate)) {
        return !!data.discountStartDate && !!data.discountEndDate;
    }
    return true;
}, {
    message: "Both start and end date are required for a discount",
    path: ["discountStartDate"],
}).refine(data => {
    if(data.discountStartDate && data.discountEndDate) {
        return data.discountEndDate >= data.discountStartDate;
    }
    return true;
}, {
    message: "End date must be after start date",
    path: ["discountEndDate"],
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
      price: 0,
      stock: 0,
      discountPercentage: 0,
    },
  });
  
  const refreshStateFromDataManager = () => {
      setItems([...dataManager.menuItems]);
  }

  const onSubmit = (data: MenuFormValues) => {
    const newMenuItem: MenuItem = {
      id: data.id || new Date().toISOString(),
      name: data.name,
      category: data.category,
      price: data.price,
      stock: data.stock,
      availability: editingItem ? editingItem.availability : "available",
      ...(data.discountPercentage && data.discountStartDate && data.discountEndDate
        ? {
            discount: {
              percentage: data.discountPercentage,
              startDate: data.discountStartDate,
              endDate: data.discountEndDate,
            },
          }
        : {}),
    };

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
      form.reset({
        id: item.id,
        name: item.name,
        category: item.category,
        price: item.price,
        stock: item.stock,
        discountPercentage: item.discount?.percentage || 0,
        discountStartDate: item.discount?.startDate,
        discountEndDate: item.discount?.endDate
      });
    } else {
      form.reset({
        name: "",
        category: "",
        price: 0,
        stock: 0,
        discountPercentage: 0,
        discountStartDate: undefined,
        discountEndDate: undefined,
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
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Menu List</CardTitle>
        <Button onClick={() => handleOpenForm()}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add Item
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Discount</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.name}</TableCell>
                <TableCell>{item.category}</TableCell>
                <TableCell>Rp{item.price.toLocaleString('id-ID')}</TableCell>
                <TableCell>{item.stock}</TableCell>
                <TableCell>
                  {item.discount ? (
                     <Badge variant="secondary">{item.discount.percentage}% off</Badge>
                  ) : (
                    "N/A"
                  )}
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
      </CardContent>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[625px]">
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit" : "Add"} Menu Item</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="category" render={({ field }) => (
                  <FormItem><FormLabel>Category</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="price" render={({ field }) => (
                  <FormItem><FormLabel>Price</FormLabel><FormControl><Input type="number" step="1000" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="stock" render={({ field }) => (
                  <FormItem><FormLabel>Stock</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>

              <div className="space-y-2 pt-4 border-t">
                <h4 className="font-medium">Time-limited Discount (Optional)</h4>
                 <FormField control={form.control} name="discountPercentage" render={({ field }) => (
                  <FormItem><FormLabel>Discount (%)</FormLabel><FormControl><Input type="number" placeholder="e.g., 10" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="discountStartDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Start Date</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "w-full pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value ? (
                                    format(field.value, "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) =>
                                  date < new Date(new Date().setHours(0,0,0,0))
                                }
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name="discountEndDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>End Date</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "w-full pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value ? (
                                    format(field.value, "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) =>
                                  date < (form.getValues("discountStartDate") || new Date(new Date().setHours(0,0,0,0)))
                                }
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="ghost" onClick={handleCloseForm}>Batal</Button>
                <Button type="submit">Simpan</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

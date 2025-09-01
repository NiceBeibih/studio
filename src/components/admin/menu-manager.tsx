
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PlusCircle, Trash, Pencil } from "lucide-react";
import { format, parseISO } from "date-fns";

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
import { Badge } from "@/components/ui/badge";
import type { MenuItem } from "@/lib/data";
import { dataManager } from "@/lib/data";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Name must be at least 2 characters."),
  category: z.string().min(2, "Category is required."),
  price: z.any().refine(val => !isNaN(parseFloat(String(val).replace(/,/g, ''))), {message: "Price must be a number."}).transform(val => parseFloat(String(val).replace(/,/g, ''))),
  stock: z.coerce.number().int().nonnegative("Stock must be a non-negative integer."),
  discountPercentage: z.any().refine(val => {
    const num = parseFloat(String(val).replace('%', ''));
    return val === null || val === undefined || val === '' || (!isNaN(num) && num >= 0 && num <= 100);
  }, {message: "Discount must be between 0 and 100."}).transform(val => {
      if (val === null || val === undefined || val === '') return null;
      return parseFloat(String(val).replace('%', ''));
  }).nullable(),
  discountStartDate: z.string().optional().nullable(),
  discountEndDate: z.string().optional().nullable(),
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
      discountPercentage: null,
      discountStartDate: "",
      discountEndDate: "",
    },
  });
  
  const refreshStateFromDataManager = () => {
      setItems([...dataManager.menuItems]);
  }

  const onSubmit = (data: MenuFormValues) => {
    const hasDiscount = data.discountPercentage && data.discountPercentage > 0 && data.discountStartDate && data.discountEndDate;

    const newMenuItem: MenuItem = {
      id: data.id || new Date().toISOString(),
      name: data.name,
      category: data.category,
      price: data.price,
      stock: data.stock,
      availability: editingItem ? editingItem.availability : "available",
      ...(hasDiscount
        ? {
            discount: {
              percentage: data.discountPercentage!,
              startDate: parseISO(data.discountStartDate!),
              endDate: parseISO(data.discountEndDate!),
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
        discountPercentage: item.discount?.percentage,
        discountStartDate: item.discount?.startDate ? format(item.discount.startDate, 'yyyy-MM-dd') : "",
        discountEndDate: item.discount?.endDate ? format(item.discount.endDate, 'yyyy-MM-dd') : "",
      });
    } else {
      form.reset({
        name: "",
        category: "",
        price: 0,
        stock: 0,
        discountPercentage: null,
        discountStartDate: "",
        discountEndDate: "",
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
              <TableHead className="hidden md:table-cell">Stock</TableHead>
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
                <TableCell className="hidden md:table-cell">{item.stock}</TableCell>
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
                  <FormItem><FormLabel>Price</FormLabel><FormControl><Input
                    {...field}
                    placeholder="e.g., 10,000"
                    onChange={(e) => {
                        const value = e.target.value.replace(/[^0-9]/g, '');
                        if (value) {
                            field.onChange(parseInt(value, 10).toLocaleString('id-ID'));
                        } else {
                            field.onChange('');
                        }
                    }}
                    onBlur={(e) => {
                      const value = e.target.value.replace(/,/g, '');
                      field.onChange(value ? parseFloat(value).toLocaleString('id-ID') : '');
                    }}
                    value={field.value ? Number(String(field.value).replace(/,/g, '')).toLocaleString('id-ID') : ''}
                   /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="stock" render={({ field }) => (
                  <FormItem><FormLabel>Stock</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h4 className="font-medium">Discount (Optional)</h4>
                 <FormField control={form.control} name="discountPercentage" render={({ field }) => (
                  <FormItem><FormLabel>Discount (%)</FormLabel><FormControl><Input 
                    {...field} 
                    placeholder="e.g., 10" 
                    value={field.value !== null && field.value !== undefined ? `${field.value}%` : ''}
                    onChange={e => {
                        const value = e.target.value.replace('%', '');
                        if (value === '' || (/^\d+$/.test(value) && parseInt(value) >= 0 && parseInt(value) <= 100)) {
                            field.onChange(value);
                        }
                    }}
                    onBlur={e => {
                        const value = e.target.value.replace('%','');
                        if (value) {
                            field.onChange(value);
                        }
                    }}
                  /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="discountStartDate" render={({ field }) => (
                        <FormItem><FormLabel>Start Date</FormLabel><FormControl><Input type="date" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="discountEndDate" render={({ field }) => (
                        <FormItem><FormLabel>End Date</FormLabel><FormControl><Input type="date" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>
                    )} />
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

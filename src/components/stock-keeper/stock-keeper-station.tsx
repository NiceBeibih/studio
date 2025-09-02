
"use client";

import { useState, useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PlusCircle, ArrowRight, ArrowLeft, XCircle, Trash2, ShoppingCart, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { dataManager, type InventoryItem, type InventoryCategory, type InventoryLog, type PurchaseRequest } from "@/lib/data";
import type { Role } from "@/lib/auth";
import { Textarea } from "../ui/textarea";
import { ScrollArea } from "../ui/scroll-area";
import { cn } from "@/lib/utils";

const stockTableSchema = z.object({
  items: z.array(z.object({
    itemId: z.string(),
    itemName: z.string(),
    currentStock: z.coerce.number(),
    unit: z.string(),
    in: z.coerce.number().optional(),
    out: z.coerce.number().optional(),
    expired: z.coerce.number().optional(),
    waste: z.coerce.number().optional(),
  }))
});

const purchaseFormSchema = z.object({
    notes: z.string().optional(),
    items: z.array(z.object({
        itemName: z.string().min(1, "Item name is required."),
        quantity: z.coerce.number().positive("Quantity must be positive."),
        unit: z.string().min(1, "Unit is required."),
    })).nonempty("Please add at least one item to the request.")
});

type StockTableValues = z.infer<typeof stockTableSchema>;
type PurchaseFormValues = z.infer<typeof purchaseFormSchema>;

const roleToCategoryMap: Record<string, InventoryCategory> = {
    'stock-keeper-kitchen': 'Kitchen',
    'stock-keeper-floor': 'Floor',
    'stock-keeper-facility': 'Facilities',
    'stock-keeper-factory': 'Factory',
};

export default function StockKeeperStation() {
  const [userRole, setUserRole] = useState<Role | null>(null);
  const [category, setCategory] = useState<InventoryCategory | null>(null);
  const [isPurchaseFormOpen, setIsPurchaseFormOpen] = useState(false);

  const { toast } = useToast();

  const stockForm = useForm<StockTableValues>({
    resolver: zodResolver(stockTableSchema),
  });

  const purchaseForm = useForm<PurchaseFormValues>({
      resolver: zodResolver(purchaseFormSchema),
      defaultValues: { notes: "", items: [{ itemName: "", quantity: 1, unit: "" }] },
  });

  const { fields: purchaseFields, append: purchaseAppend, remove: purchaseRemove } = useFieldArray({
    control: purchaseForm.control,
    name: "items",
  });

  const { fields: stockFields, reset: resetStockForm } = useFieldArray({
    control: stockForm.control,
    name: "items"
  });

  useEffect(() => {
    const role = localStorage.getItem("userRole") as Role;
    if (role && role.startsWith('stock-keeper')) {
        setUserRole(role);
        const cat = roleToCategoryMap[role];
        if (cat) {
            setCategory(cat);
            refreshState(cat);
        }
    }
  }, []);

  const refreshState = (currentCategory: InventoryCategory) => {
    const categoryItems = dataManager.inventoryItems.filter(i => i.category === currentCategory);
    const formValues = categoryItems.map(item => ({
        itemId: item.id,
        itemName: item.name,
        currentStock: item.stock,
        unit: item.unit,
        in: 0,
        out: 0,
        expired: 0,
        waste: 0,
    }));
    resetStockForm(formValues);
  };
  
  const watchedItems = stockForm.watch("items");

  const onStockSubmit = (data: StockTableValues) => {
    const username = localStorage.getItem('username') || 'unknown';
    const newLogs: InventoryLog[] = [];
    const updatedItems: { [itemId: string]: number } = {};

    data.items.forEach(item => {
        let stockChanged = false;
        let newStock = item.currentStock;

        const processLog = (type: InventoryLog['type'], quantity: number) => {
            if (quantity > 0) {
                newLogs.push({
                    id: `log-${Date.now()}-${Math.random()}`,
                    itemId: item.itemId,
                    type,
                    quantity,
                    timestamp: new Date(),
                    recordedBy: username,
                });
                if (type === 'in') newStock += quantity;
                else newStock -= quantity;
                stockChanged = true;
            }
        };

        processLog('in', item.in || 0);
        processLog('out', item.out || 0);
        processLog('expired', item.expired || 0);
        processLog('waste', item.waste || 0);

        if (stockChanged) {
            updatedItems[item.itemId] = newStock;
        }
    });

    if (newLogs.length === 0) {
        toast({ title: "Tidak ada perubahan", description: "Tidak ada data baru untuk disimpan.", variant: "destructive" });
        return;
    }

    // Batch update dataManager
    dataManager.inventoryLogs.push(...newLogs);
    dataManager.inventoryItems = dataManager.inventoryItems.map(item => {
        if (item.id in updatedItems) {
            return { ...item, stock: updatedItems[item.id] };
        }
        return item;
    });

    toast({ title: "Sukses", description: `${newLogs.length} catatan stok berhasil disimpan.` });
    
    if (category) {
        refreshState(category);
    }
  };

   const onPurchaseSubmit = (data: PurchaseFormValues) => {
    const username = localStorage.getItem('username') || 'unknown';
    if (!category) return;
    
    const inventoryItemsForCategory = dataManager.inventoryItems.filter(i => i.category === category);
    
    const newRequest: PurchaseRequest = {
        id: `pr-${Date.now()}`,
        requestedBy: username,
        category: category,
        items: data.items.map(item => ({...item, isCustom: !inventoryItemsForCategory.some(i => i.name.toLowerCase() === item.itemName.toLowerCase())})),
        status: 'pending',
        createdAt: new Date(),
        notes: data.notes,
    };
    
    dataManager.addPurchaseRequest(newRequest);
    toast({ title: "Sukses", description: "Permintaan pembelian berhasil dikirim." });
    setIsPurchaseFormOpen(false);
    purchaseForm.reset({ items: [{ itemName: "", quantity: 1, unit: "" }] });
  };
  

  if (!category) {
    return <p>Memuat atau peran tidak valid...</p>;
  }

  return (
    <div className="space-y-6">
        <Form {...stockForm}>
            <form onSubmit={stockForm.handleSubmit(onStockSubmit)}>
                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle>Manajemen Stok untuk {category}</CardTitle>
                                <CardDescription>Ubah stok langsung di tabel dan simpan semua perubahan sekaligus.</CardDescription>
                            </div>
                            <div className="flex gap-2">
                                 <Dialog open={isPurchaseFormOpen} onOpenChange={setIsPurchaseFormOpen}>
                                    <DialogTrigger asChild>
                                        <Button variant="outline">
                                            <ShoppingCart className="mr-2 h-4 w-4" /> Buat Permintaan Pembelian
                                        </Button>
                                    </DialogTrigger>
                                     <DialogContent className="sm:max-w-[625px]">
                                        <DialogHeader>
                                            <DialogTitle>Buat Permintaan Pembelian</DialogTitle>
                                            <DialogDescription>Minta item baru untuk kategori {category}.</DialogDescription>
                                        </DialogHeader>
                                        <Form {...purchaseForm}>
                                            <form onSubmit={purchaseForm.handleSubmit(onPurchaseSubmit)} id="purchase-form" className="space-y-4">
                                                <ScrollArea className="max-h-64 pr-2">
                                                    <div className="space-y-2">
                                                    {purchaseFields.map((field, index) => (
                                                        <div key={field.id} className="grid grid-cols-12 gap-2 items-end">
                                                            <div className="col-span-5">
                                                                <FormField
                                                                    control={purchaseForm.control}
                                                                    name={`items.${index}.itemName`}
                                                                    render={({ field }) => <FormItem>
                                                                        {index === 0 && <FormLabel>Nama Item</FormLabel>}
                                                                        <FormControl><Input {...field} placeholder="Cth: Minyak Zaitun"/></FormControl>
                                                                        <FormMessage/>
                                                                    </FormItem>}
                                                                />
                                                            </div>
                                                            <div className="col-span-3">
                                                                 <FormField
                                                                    control={purchaseForm.control}
                                                                    name={`items.${index}.quantity`}
                                                                    render={({ field }) => <FormItem>
                                                                        {index === 0 && <FormLabel>Jml</FormLabel>}
                                                                        <FormControl><Input type="number" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 0)}/></FormControl>
                                                                        <FormMessage/>
                                                                    </FormItem>}
                                                                />
                                                            </div>
                                                            <div className="col-span-3">
                                                                 <FormField
                                                                    control={purchaseForm.control}
                                                                    name={`items.${index}.unit`}
                                                                    render={({ field }) => <FormItem>
                                                                        {index === 0 && <FormLabel>Unit</FormLabel>}
                                                                        <FormControl><Input {...field} placeholder="Cth: botol"/></FormControl>
                                                                        <FormMessage/>
                                                                    </FormItem>}
                                                                />
                                                            </div>
                                                            <div className="col-span-1">
                                                                <Button type="button" variant="ghost" size="icon" onClick={() => purchaseRemove(index)} disabled={purchaseFields.length <= 1}>
                                                                    <Trash2 className="h-4 w-4 text-destructive"/>
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                    </div>
                                                </ScrollArea>

                                                <Button type="button" variant="outline" size="sm" onClick={() => purchaseAppend({ itemName: '', quantity: 1, unit: '' })}>
                                                    <PlusCircle className="mr-2 h-4 w-4"/> Tambah Item
                                                </Button>

                                                 <FormField
                                                    control={purchaseForm.control}
                                                    name="notes"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>Catatan (Opsional)</FormLabel>
                                                            <FormControl><Textarea {...field} placeholder="Detail tambahan untuk admin..."/></FormControl>
                                                            <FormMessage/>
                                                        </FormItem>
                                                    )}
                                                />
                                            </form>
                                        </Form>
                                        <DialogFooter>
                                            <Button type="button" variant="ghost" onClick={() => setIsPurchaseFormOpen(false)}>Batal</Button>
                                            <Button type="submit" form="purchase-form">Kirim Permintaan</Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                                <Button type="submit">
                                    <Save className="mr-2 h-4 w-4" /> Simpan Perubahan
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <ScrollArea className="h-[65vh]">
                            <Table stickyHeader>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[25%]">Item</TableHead>
                                        <TableHead className="text-center w-[10%]">Stok Saat Ini</TableHead>
                                        <TableHead className="text-center w-[15%] text-green-500">Masuk</TableHead>
                                        <TableHead className="text-center w-[15%] text-yellow-500">Keluar</TableHead>
                                        <TableHead className="text-center w-[15%] text-orange-500">Kadaluarsa</TableHead>
                                        <TableHead className="text-center w-[15%] text-red-500">Terbuang</TableHead>
                                        <TableHead className="text-center w-[10%]">Stok Akhir</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {stockFields.map((field, index) => {
                                        const watchedItem = watchedItems?.[index] || {};
                                        const finalStock = (watchedItem.currentStock || 0) + (watchedItem.in || 0) - (watchedItem.out || 0) - (watchedItem.expired || 0) - (watchedItem.waste || 0);

                                        return (
                                            <TableRow key={field.id}>
                                                <TableCell className="font-medium">{field.itemName}</TableCell>
                                                <TableCell className="text-center">{field.currentStock} <span className="text-muted-foreground text-xs">{field.unit}</span></TableCell>
                                                
                                                <TableCell><FormField control={stockForm.control} name={`items.${index}.in`} render={({ field }) => <Input type="number" className="text-center" {...field} placeholder="0" />}/></TableCell>
                                                <TableCell><FormField control={stockForm.control} name={`items.${index}.out`} render={({ field }) => <Input type="number" className="text-center" {...field} placeholder="0" />}/></TableCell>
                                                <TableCell><FormField control={stockForm.control} name={`items.${index}.expired`} render={({ field }) => <Input type="number" className="text-center" {...field} placeholder="0" />}/></TableCell>
                                                <TableCell><FormField control={stockForm.control} name={`items.${index}.waste`} render={({ field }) => <Input type="number" className="text-center" {...field} placeholder="0" />}/></TableCell>

                                                <TableCell className={cn("text-center font-bold", finalStock < 0 ? "text-destructive" : "")}>
                                                    {finalStock}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                    </CardContent>
                </Card>
            </form>
        </Form>
    </div>
  );
}


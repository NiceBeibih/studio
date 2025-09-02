

"use client";

import { useState, useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PlusCircle, Trash2, ShoppingCart, Save, ArrowDownCircle, ArrowUpCircle, XCircle, TrashIcon } from "lucide-react";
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
import { Separator } from "../ui/separator";
import { Label } from "../ui/label";

type StockLogData = {
  itemId: string;
  itemName: string;
  currentStock: number;
  unit: string;
  in: number;
  out: number;
  expired: number;
  waste: number;
};

const purchaseFormSchema = z.object({
    notes: z.string().optional(),
    items: z.array(z.object({
        itemName: z.string().min(1, "Item name is required."),
        quantity: z.coerce.number().positive("Quantity must be positive."),
        unit: z.string().min(1, "Unit is required."),
    })).nonempty("Please add at least one item to the request.")
});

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
  const [stockLogData, setStockLogData] = useState<StockLogData[]>([]);

  const { toast } = useToast();

  const purchaseForm = useForm<PurchaseFormValues>({
      resolver: zodResolver(purchaseFormSchema),
      defaultValues: { notes: "", items: [{ itemName: "", quantity: 1, unit: "" }] },
  });

  const { fields: purchaseFields, append: purchaseAppend, remove: purchaseRemove } = useFieldArray({
    control: purchaseForm.control,
    name: "items",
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
    setStockLogData(formValues);
  };
  
  const handleStockInputChange = (itemId: string, field: keyof StockLogData, value: string) => {
      const numValue = parseInt(value, 10);
      if (isNaN(numValue) && value !== '') return;

      setStockLogData(prevData =>
        prevData.map(item => 
            item.itemId === itemId ? { ...item, [field]: isNaN(numValue) ? 0 : numValue } : item
        )
      );
  }


  const onStockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const username = localStorage.getItem('username') || 'unknown';
    const newLogs: InventoryLog[] = [];
    const updatedItems: { [itemId: string]: number } = {};

    stockLogData.forEach(item => {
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
        
        processLog('in', item.in);
        processLog('out', item.out);
        processLog('expired', item.expired);
        processLog('waste', item.waste);

        if (stockChanged) {
            updatedItems[item.itemId] = newStock;
        }
    });

    if (newLogs.length === 0) {
        toast({ title: "Tidak ada perubahan", description: "Tidak ada data baru untuk disimpan.", variant: "destructive" });
        return;
    }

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
        <form onSubmit={onStockSubmit}>
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                        <div>
                            <CardTitle>Manajemen Stok untuk {category}</CardTitle>
                            <CardDescription>Ubah stok dan simpan semua perubahan sekaligus.</CardDescription>
                        </div>
                        <div className="flex gap-2 w-full md:w-auto">
                             <Dialog open={isPurchaseFormOpen} onOpenChange={setIsPurchaseFormOpen}>
                                <DialogTrigger asChild>
                                    <Button type="button" variant="outline" className="flex-1">
                                        <ShoppingCart className="mr-2 h-4 w-4" /> Buat Permintaan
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
                            <Button type="submit" className="flex-1">
                                <Save className="mr-2 h-4 w-4" /> Simpan
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {/* Desktop Table */}
                    <div className="hidden md:block">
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
                                    {stockLogData.map((item) => {
                                        const finalStock = item.currentStock + item.in - item.out - item.expired - item.waste;
                                        return (
                                            <TableRow key={item.itemId}>
                                                <TableCell className="font-medium">{item.itemName}</TableCell>
                                                <TableCell className="text-center">{item.currentStock} <span className="text-muted-foreground text-xs">{item.unit}</span></TableCell>
                                                <TableCell><Input type="number" className="text-center" value={item.in} onChange={(e) => handleStockInputChange(item.itemId, 'in', e.target.value)} placeholder="0" /></TableCell>
                                                <TableCell><Input type="number" className="text-center" value={item.out} onChange={(e) => handleStockInputChange(item.itemId, 'out', e.target.value)} placeholder="0" /></TableCell>
                                                <TableCell><Input type="number" className="text-center" value={item.expired} onChange={(e) => handleStockInputChange(item.itemId, 'expired', e.target.value)} placeholder="0" /></TableCell>
                                                <TableCell><Input type="number" className="text-center" value={item.waste} onChange={(e) => handleStockInputChange(item.itemId, 'waste', e.target.value)} placeholder="0" /></TableCell>
                                                <TableCell className={cn("text-center font-bold", finalStock < 0 ? "text-destructive" : "")}>
                                                    {finalStock}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                    </div>

                    {/* Mobile Card List */}
                    <div className="block md:hidden">
                        <ScrollArea className="h-[calc(100vh-220px)]">
                             <div className="space-y-4">
                                {stockLogData.map(item => {
                                    const finalStock = item.currentStock + item.in - item.out - item.expired - item.waste;
                                    return (
                                        <div key={item.itemId} className="p-4 border rounded-lg space-y-4">
                                            <div>
                                                <h3 className="font-bold">{item.itemName}</h3>
                                                <p className="text-sm text-muted-foreground">Stok Saat Ini: {item.currentStock} {item.unit}</p>
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                 <div>
                                                    <Label htmlFor={`in-${item.itemId}`} className="flex items-center text-green-500 mb-1"><ArrowDownCircle className="w-4 h-4 mr-1"/> Masuk</Label>
                                                    <Input id={`in-${item.itemId}`} type="number" value={item.in} onChange={(e) => handleStockInputChange(item.itemId, 'in', e.target.value)} placeholder="0" />
                                                 </div>
                                                 <div>
                                                    <Label htmlFor={`out-${item.itemId}`} className="flex items-center text-yellow-500 mb-1"><ArrowUpCircle className="w-4 h-4 mr-1"/> Keluar</Label>
                                                    <Input id={`out-${item.itemId}`} type="number" value={item.out} onChange={(e) => handleStockInputChange(item.itemId, 'out', e.target.value)} placeholder="0" />
                                                 </div>
                                                 <div>
                                                    <Label htmlFor={`expired-${item.itemId}`} className="flex items-center text-orange-500 mb-1"><XCircle className="w-4 h-4 mr-1"/> Kadaluarsa</Label>
                                                    <Input id={`expired-${item.itemId}`} type="number" value={item.expired} onChange={(e) => handleStockInputChange(item.itemId, 'expired', e.target.value)} placeholder="0" />
                                                 </div>
                                                 <div>
                                                    <Label htmlFor={`waste-${item.itemId}`} className="flex items-center text-red-500 mb-1"><TrashIcon className="w-4 h-4 mr-1"/> Terbuang</Label>
                                                    <Input id={`waste-${item.itemId}`} type="number" value={item.waste} onChange={(e) => handleStockInputChange(item.itemId, 'waste', e.target.value)} placeholder="0" />
                                                 </div>
                                            </div>
                                            <Separator />
                                            <div className="flex justify-between items-center">
                                                <p className="text-sm font-medium">Perkiraan Stok Akhir</p>
                                                <p className={cn("text-lg font-bold", finalStock < 0 ? "text-destructive" : "")}>{finalStock}</p>
                                            </div>
                                        </div>
                                    )
                                })}
                             </div>
                        </ScrollArea>
                    </div>
                </CardContent>
            </Card>
        </form>
    </div>
  );
}



"use client";

import { useState, useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PlusCircle, ArrowRight, ArrowLeft, XCircle, Trash2, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { dataManager, type InventoryItem, type InventoryCategory, type InventoryLog, type PurchaseRequest, type PurchaseRequestItem } from "@/lib/data";
import type { Role } from "@/lib/auth";
import { Textarea } from "../ui/textarea";
import { ScrollArea } from "../ui/scroll-area";

const logFormSchema = z.object({
  itemId: z.string().min(1, "Please select an item."),
  type: z.enum(["in", "out", "expired", "waste"]),
  quantity: z.coerce.number().positive("Quantity must be a positive number."),
});

const purchaseFormSchema = z.object({
    notes: z.string().optional(),
    items: z.array(z.object({
        itemName: z.string().min(1, "Item name is required."),
        quantity: z.coerce.number().positive("Quantity must be positive."),
        unit: z.string().min(1, "Unit is required."),
    })).nonempty("Please add at least one item to the request.")
});

type LogFormValues = z.infer<typeof logFormSchema>;
type PurchaseFormValues = z.infer<typeof purchaseFormSchema>;

const roleToCategoryMap: Record<string, InventoryCategory> = {
    'stock-keeper-kitchen': 'Kitchen',
    'stock-keeper-floor': 'Floor',
    'stock-keeper-facility': 'Facilities',
    'stock-keeper-factory': 'Factory',
};

const logTypeDisplay: Record<InventoryLog['type'], { text: string; icon: React.ReactNode; color: string }> = {
    'in': { text: 'Masuk', icon: <ArrowLeft className="h-4 w-4"/>, color: 'text-green-500' },
    'out': { text: 'Keluar', icon: <ArrowRight className="h-4 w-4"/>, color: 'text-yellow-500' },
    'expired': { text: 'Kadaluarsa', icon: <XCircle className="h-4 w-4"/>, color: 'text-orange-500' },
    'waste': { text: 'Terbuang', icon: <Trash2 className="h-4 w-4"/>, color: 'text-red-500' },
}

export default function StockKeeperStation() {
  const [userRole, setUserRole] = useState<Role | null>(null);
  const [category, setCategory] = useState<InventoryCategory | null>(null);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [logs, setLogs] = useState<InventoryLog[]>([]);
  const [isLogFormOpen, setIsLogFormOpen] = useState(false);
  const [isPurchaseFormOpen, setIsPurchaseFormOpen] = useState(false);

  const { toast } = useToast();

  const logForm = useForm<LogFormValues>({
    resolver: zodResolver(logFormSchema),
    defaultValues: { type: "in", quantity: 0 },
  });

  const purchaseForm = useForm<PurchaseFormValues>({
      resolver: zodResolver(purchaseFormSchema),
      defaultValues: { notes: "", items: [{ itemName: "", quantity: 1, unit: "" }] },
  });

  const { fields, append, remove } = useFieldArray({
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
    setItems(dataManager.inventoryItems.filter(i => i.category === currentCategory));
    setLogs(dataManager.inventoryLogs.filter(log => {
        const item = dataManager.inventoryItems.find(i => i.id === log.itemId);
        return item?.category === currentCategory;
    }).sort((a,b) => b.timestamp.getTime() - a.timestamp.getTime()));
  };

  const onLogSubmit = (data: LogFormValues) => {
    const username = localStorage.getItem('username') || 'unknown';
    const item = dataManager.inventoryItems.find(i => i.id === data.itemId);

    if (!item) {
        toast({ title: "Error", description: "Item not found.", variant: "destructive" });
        return;
    }
    
    // Update stock
    let newStock = item.stock;
    if(data.type === 'in') {
        newStock += data.quantity;
    } else {
        newStock -= data.quantity;
    }
    
    if (newStock < 0) {
        toast({ title: "Error", description: "Not enough stock for this operation.", variant: "destructive" });
        return;
    }
    
    // Create log
    const newLog: InventoryLog = {
        id: `log-${Date.now()}`,
        itemId: data.itemId,
        type: data.type,
        quantity: data.quantity,
        timestamp: new Date(),
        recordedBy: username,
    }
    
    dataManager.inventoryLogs.push(newLog);
    dataManager.inventoryItems = dataManager.inventoryItems.map(i => i.id === data.itemId ? {...i, stock: newStock} : i);
    
    toast({ title: "Success", description: "Stock log recorded." });
    
    if (category) {
        refreshState(category);
    }
    setIsLogFormOpen(false);
    logForm.reset({type: 'in', quantity: 0});
  };

   const onPurchaseSubmit = (data: PurchaseFormValues) => {
    const username = localStorage.getItem('username') || 'unknown';
    if (!category) return;
    
    const newRequest: PurchaseRequest = {
        id: `pr-${Date.now()}`,
        requestedBy: username,
        category: category,
        items: data.items.map(item => ({...item, isCustom: !items.some(i => i.name.toLowerCase() === item.itemName.toLowerCase())})),
        status: 'pending',
        createdAt: new Date(),
        notes: data.notes,
    };
    
    dataManager.addPurchaseRequest(newRequest);
    toast({ title: "Success", description: "Purchase request submitted." });
    setIsPurchaseFormOpen(false);
    purchaseForm.reset({ items: [{ itemName: "", quantity: 1, unit: "" }] });
  };
  

  if (!category) {
    return <p>Loading or invalid role...</p>;
  }

  return (
    <div className="grid md:grid-cols-3 gap-8">
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Stock Levels for {category}</CardTitle>
            <CardDescription>Current stock levels for your assigned category.</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-96">
                <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Current Stock</TableHead>
                    <TableHead>Unit</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {items.map((item) => (
                    <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell>{item.stock}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                    </TableRow>
                    ))}
                </TableBody>
                </Table>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      <div>
        <div className="space-y-4">
            <Dialog open={isLogFormOpen} onOpenChange={setIsLogFormOpen}>
                <DialogTrigger asChild>
                    <Button className="w-full">
                        <PlusCircle className="mr-2 h-4 w-4" /> Record Stock Change
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Record Stock Change</DialogTitle>
                        <DialogDescription>Log a new stock transaction for {category}.</DialogDescription>
                    </DialogHeader>
                    <Form {...logForm}>
                    <form onSubmit={logForm.handleSubmit(onLogSubmit)} className="space-y-6 py-4">
                        <FormField control={logForm.control} name="itemId" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Item</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger><SelectValue placeholder="Select an item" /></SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {items.map(item => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={logForm.control} name="type" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Transaction Type</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger><SelectValue placeholder="Select transaction type" /></SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        <SelectItem value="in">Incoming Stock</SelectItem>
                                        <SelectItem value="out">Outgoing Stock</SelectItem>
                                        <SelectItem value="expired">Expired Stock</SelectItem>
                                        <SelectItem value="waste">Wasted Stock</SelectItem>
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={logForm.control} name="quantity" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Quantity</FormLabel>
                                <FormControl><Input type="number" {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <DialogFooter>
                            <Button type="button" variant="ghost" onClick={() => setIsLogFormOpen(false)}>Cancel</Button>
                            <Button type="submit">Save Record</Button>
                        </DialogFooter>
                    </form>
                    </Form>
                </DialogContent>
            </Dialog>

            <Dialog open={isPurchaseFormOpen} onOpenChange={setIsPurchaseFormOpen}>
                <DialogTrigger asChild>
                    <Button variant="outline" className="w-full">
                        <ShoppingCart className="mr-2 h-4 w-4" /> Create Purchase Request
                    </Button>
                </DialogTrigger>
                 <DialogContent className="sm:max-w-[625px]">
                    <DialogHeader>
                        <DialogTitle>Create Purchase Request</DialogTitle>
                        <DialogDescription>Request new items for the {category} category.</DialogDescription>
                    </DialogHeader>
                    <Form {...purchaseForm}>
                        <form onSubmit={purchaseForm.handleSubmit(onPurchaseSubmit)} className="space-y-4">
                            <ScrollArea className="max-h-64 pr-2">
                                <div className="space-y-2">
                                {fields.map((field, index) => (
                                    <div key={field.id} className="grid grid-cols-12 gap-2 items-end">
                                        <div className="col-span-5">
                                            <FormField
                                                control={purchaseForm.control}
                                                name={`items.${index}.itemName`}
                                                render={({ field }) => <FormItem>
                                                    {index === 0 && <FormLabel>Item Name</FormLabel>}
                                                    <FormControl><Input {...field} placeholder="e.g. Olive Oil"/></FormControl>
                                                    <FormMessage/>
                                                </FormItem>}
                                            />
                                        </div>
                                        <div className="col-span-3">
                                             <FormField
                                                control={purchaseForm.control}
                                                name={`items.${index}.quantity`}
                                                render={({ field }) => <FormItem>
                                                    {index === 0 && <FormLabel>Qty</FormLabel>}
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
                                                    <FormControl><Input {...field} placeholder="e.g. bottle"/></FormControl>
                                                    <FormMessage/>
                                                </FormItem>}
                                            />
                                        </div>
                                        <div className="col-span-1">
                                            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} disabled={fields.length <= 1}>
                                                <Trash2 className="h-4 w-4 text-destructive"/>
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                </div>
                            </ScrollArea>

                            <Button type="button" variant="outline" size="sm" onClick={() => append({ itemName: '', quantity: 1, unit: '' })}>
                                <PlusCircle className="mr-2 h-4 w-4"/> Add Item
                            </Button>

                             <FormField
                                control={purchaseForm.control}
                                name="notes"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Notes (Optional)</FormLabel>
                                        <FormControl><Textarea {...field} placeholder="Additional details for the admin..."/></FormControl>
                                        <FormMessage/>
                                    </FormItem>
                                )}
                            />
                            
                            <DialogFooter>
                                <Button type="button" variant="ghost" onClick={() => setIsPurchaseFormOpen(false)}>Cancel</Button>
                                <Button type="submit">Submit Request</Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
        </div>
        
        <Card className="mt-8">
            <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Last 5 transactions for {category}.</CardDescription>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-72">
                    <div className="space-y-4 pr-4">
                        {logs.slice(0,10).map(log => {
                            const item = items.find(i => i.id === log.itemId);
                            const displayInfo = logTypeDisplay[log.type];
                            return (
                                <div key={log.id} className="flex items-center justify-between text-sm">
                                    <div className="flex items-center gap-2">
                                        <span className={displayInfo.color}>{displayInfo.icon}</span>
                                        <div>
                                            <p className="font-medium">{item?.name || 'Unknown Item'}</p>
                                            <p className="text-xs text-muted-foreground">{displayInfo.text} by {log.recordedBy}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className={`font-semibold ${displayInfo.color}`}>{log.type === 'in' ? '+' : '-'}{log.quantity}</p>
                                        <p className="text-xs text-muted-foreground">{log.timestamp.toLocaleTimeString()}</p>
                                    </div>
                                </div>
                            )
                        })}
                        {logs.length === 0 && <p className="text-sm text-muted-foreground text-center">No recent activity.</p>}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>

      </div>
    </div>
  );
}



"use client";

import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PlusCircle, ArrowRight, ArrowLeft, XCircle, Trash2, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { dataManager, type InventoryItem, type InventoryCategory, type InventoryLog } from "@/lib/data";
import type { Role } from "@/lib/auth";

const formSchema = z.object({
  itemId: z.string().min(1, "Please select an item."),
  type: z.enum(["in", "out", "expired", "waste"]),
  quantity: z.coerce.number().positive("Quantity must be a positive number."),
});

type LogFormValues = z.infer<typeof formSchema>;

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
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { toast } = useToast();

  const form = useForm<LogFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { type: "in", quantity: 0 },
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

  const onSubmit = (data: LogFormValues) => {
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
    setIsFormOpen(false);
    form.reset({type: 'in', quantity: 0});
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
          </CardContent>
        </Card>
      </div>

      <div>
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
                <Button className="w-full mb-8">
                    <PlusCircle className="mr-2 h-4 w-4" /> Record Stock Change
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Record Stock Change</DialogTitle>
                    <CardDescription>Log a new stock transaction for {category}.</CardDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
                    <FormField control={form.control} name="itemId" render={({ field }) => (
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
                    <FormField control={form.control} name="type" render={({ field }) => (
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
                    <FormField control={form.control} name="quantity" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Quantity</FormLabel>
                            <FormControl><Input type="number" {...field} /></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}/>
                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => setIsFormOpen(false)}>Cancel</Button>
                        <Button type="submit">Save Record</Button>
                    </DialogFooter>
                  </form>
                </Form>
            </DialogContent>
        </Dialog>
        
        <Card>
            <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Last 5 transactions for {category}.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {logs.slice(0,5).map(log => {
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
            </CardContent>
        </Card>

      </div>
    </div>
  );
}


"use client";

import { useState, useEffect } from "react";
import { dataManager, type MenuItem, type MenuItemAvailability, type SteakMenuItem, type AvailableSteak } from "@/lib/data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "../ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { PlusCircle, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog"

export default function KitchenAvailabilityManager() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [isStockEditorOpen, setIsStockEditorOpen] = useState(false);
  const [editingSteak, setEditingSteak] = useState<SteakMenuItem | null>(null);
  const [steakStock, setSteakStock] = useState<AvailableSteak[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    fetchAndSetData();
    const interval = setInterval(fetchAndSetData, 2000);
    return () => clearInterval(interval);
  }, []);

  const fetchAndSetData = () => {
    setMenuItems([...dataManager.menuItems]);
  };

  const handleAvailabilityChange = (itemId: string, newAvailability: MenuItemAvailability) => {
    const itemToUpdate = dataManager.menuItems.find(item => item.id === itemId);
    if (itemToUpdate) {
      itemToUpdate.availability = newAvailability;
      fetchAndSetData();
      toast({
        title: `Status diperbarui: ${itemToUpdate.name}`,
        description: `Sekarang ${newAvailability === 'available' ? 'tersedia' : 'habis terjual'}.`,
      });
    }
  };

  const openSteakStockEditor = (steak: SteakMenuItem) => {
    setEditingSteak(steak);
    setSteakStock(steak.availableStock ? JSON.parse(JSON.stringify(steak.availableStock)) : []);
    setIsStockEditorOpen(true);
  };
  
  const handleStockWeightChange = (stockId: string, newWeight: number) => {
    setSteakStock(currentStock => 
        currentStock.map(s => s.id === stockId ? {...s, weightKg: newWeight} : s)
    );
  }

  const addNewStockItem = () => {
    const prefix = editingSteak?.id.split('-')[1] || 'stk';
    const newStockItem: AvailableSteak = {
        id: `${prefix}-${Date.now()}`,
        weightKg: 1.0,
    };
    setSteakStock(current => [...current, newStockItem]);
  };

  const removeStockItem = (stockId: string) => {
    setSteakStock(current => current.filter(s => s.id !== stockId));
  }

  const saveSteakStock = () => {
    if (!editingSteak) return;
    
    const steakItem = dataManager.menuItems.find(i => i.id === editingSteak.id) as SteakMenuItem;
    if (steakItem) {
        steakItem.availableStock = steakStock;
        // Also update the main availability based on stock
        steakItem.availability = steakStock.length > 0 ? 'available' : 'sold-out';
    }

    fetchAndSetData();
    setIsStockEditorOpen(false);
    setEditingSteak(null);
    toast({
        title: `Stok untuk ${editingSteak.name} diperbarui`,
        description: `Sekarang ada ${steakStock.length} potong yang tersedia.`,
    });
  }

  return (
    <>
    <Card>
      <CardHeader>
        <CardTitle>Daftar Semua Menu</CardTitle>
        <CardDescription>Gunakan kontrol di bawah untuk menandai item sebagai tersedia atau habis.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama Menu</TableHead>
              <TableHead>Tipe</TableHead>
              <TableHead className="text-right">Status Ketersediaan</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {menuItems.map(item => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.name}</TableCell>
                <TableCell>
                  <Badge variant={item.itemType === 'steak' ? 'default' : 'secondary'}>{item.itemType}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end space-x-2">
                    {item.itemType === 'steak' ? (
                       <Button variant="outline" size="sm" onClick={() => openSteakStockEditor(item as SteakMenuItem)}>
                         Kelola Stok ({item.availableStock?.length ?? 0})
                       </Button>
                    ) : (
                        <>
                         <Label htmlFor={`avail-${item.id}`} className={cn("text-muted-foreground", item.availability === 'available' && "text-primary")}>
                            {item.availability === 'available' ? 'Tersedia' : 'Habis'}
                        </Label>
                        <Switch
                            id={`avail-${item.id}`}
                            checked={item.availability === 'available'}
                            onCheckedChange={(checked) => handleAvailabilityChange(item.id, checked ? 'available' : 'sold-out')}
                        />
                        </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>

    <Dialog open={isStockEditorOpen} onOpenChange={setIsStockEditorOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Kelola Stok untuk {editingSteak?.name}</DialogTitle>
            </DialogHeader>
            <div className="py-4 space-y-4">
                {steakStock.map((stock, index) => (
                    <div key={stock.id} className="flex items-center gap-2">
                        <Label className="w-24">Potongan #{index+1}</Label>
                        <Input 
                            type="number"
                            value={stock.weightKg}
                            onChange={(e) => handleStockWeightChange(stock.id, parseFloat(e.target.value) || 0)}
                            className="flex-1"
                        />
                         <Label>kg</Label>
                        <Button variant="ghost" size="icon" onClick={() => removeStockItem(stock.id)}><Trash2 className="w-4 h-4 text-destructive"/></Button>
                    </div>
                ))}
                 <Button variant="outline" size="sm" className="w-full" onClick={addNewStockItem}>
                    <PlusCircle className="w-4 h-4 mr-2"/> Tambah Potongan Baru
                 </Button>
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={() => setIsStockEditorOpen(false)}>Batal</Button>
                <Button onClick={saveSteakStock}>Simpan Stok</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
    </>
  );
}

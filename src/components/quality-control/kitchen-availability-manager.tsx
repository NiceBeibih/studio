
"use client";

import { useState, useEffect } from "react";
import { dataManager, type MenuItem, type MenuItemAvailability } from "@/lib/data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "../ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";

export default function KitchenAvailabilityManager() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const fetchAndSetData = () => {
        setMenuItems([...dataManager.menuItems]);
    };

    fetchAndSetData();
    const interval = setInterval(fetchAndSetData, 1000); // Poll for real-time updates
    return () => clearInterval(interval);
  }, []);

  const handleAvailabilityChange = (itemId: string, newAvailability: MenuItemAvailability) => {
    const itemToUpdate = dataManager.menuItems.find(item => item.id === itemId);
    if (itemToUpdate) {
        itemToUpdate.availability = newAvailability;
        setMenuItems([...dataManager.menuItems]); // Force re-render
        toast({
            title: `Status diperbarui: ${itemToUpdate.name}`,
            description: `Sekarang ${newAvailability === 'available' ? 'tersedia' : 'habis terjual'}.`,
        });
    }
  };

  return (
    <Card>
        <CardHeader>
            <CardTitle>Daftar Semua Menu</CardTitle>
            <CardDescription>Gunakan tombol di bawah untuk menandai item sebagai tersedia atau habis.</CardDescription>
        </CardHeader>
        <CardContent>
            {/* Desktop View */}
            <div className="hidden md:block">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nama Menu</TableHead>
                            <TableHead>Kategori</TableHead>
                            <TableHead>Tipe</TableHead>
                            <TableHead className="text-right">Status Ketersediaan</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {menuItems.map(item => (
                            <TableRow key={item.id}>
                                <TableCell className="font-medium">{item.name}</TableCell>
                                <TableCell>{item.category}</TableCell>
                                <TableCell>
                                    <Badge variant={item.itemType === 'steak' ? 'default' : 'secondary'}>
                                        {item.itemType}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex items-center justify-end space-x-2">
                                        <Label htmlFor={`avail-${item.id}`} className={cn("text-muted-foreground", item.availability === 'available' && "text-primary")}>
                                            {item.availability === 'available' ? 'Tersedia' : 'Habis'}
                                        </Label>
                                        <Switch
                                            id={`avail-${item.id}`}
                                            checked={item.availability === 'available'}
                                            onCheckedChange={(checked) => handleAvailabilityChange(item.id, checked ? 'available' : 'sold-out')}
                                        />
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
             {/* Mobile View */}
            <div className="block md:hidden space-y-4">
                {menuItems.map(item => (
                    <div key={item.id} className="p-4 border rounded-lg">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="font-bold">{item.name}</p>
                                <p className="text-sm text-muted-foreground">{item.category}</p>
                                 <Badge variant={item.itemType === 'steak' ? 'default' : 'secondary'} className="mt-1">
                                    {item.itemType}
                                </Badge>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Label htmlFor={`avail-mobile-${item.id}`} className={cn("text-sm", item.availability === 'available' ? "text-primary" : "text-destructive")}>
                                    {item.availability === 'available' ? 'Tersedia' : 'Habis'}
                                </Label>
                                <Switch
                                    id={`avail-mobile-${item.id}`}
                                    checked={item.availability === 'available'}
                                    onCheckedChange={(checked) => handleAvailabilityChange(item.id, checked ? 'available' : 'sold-out')}
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </CardContent>
    </Card>
  );
}

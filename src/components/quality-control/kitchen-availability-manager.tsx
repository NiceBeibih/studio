"use client";

import { useState } from "react";
import { dataManager, type MenuItem, type MenuItemAvailability } from "@/lib/data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function KitchenAvailabilityManager() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>(dataManager.menuItems);
  const { toast } = useToast();

  const handleAvailabilityChange = (itemId: string, newAvailability: boolean) => {
    const availability: MenuItemAvailability = newAvailability ? "available" : "sold-out";
    
    const updatedMenuItems = menuItems.map(item =>
      item.id === itemId ? { ...item, availability } : item
    );
    
    setMenuItems(updatedMenuItems);
    dataManager.menuItems = updatedMenuItems;
    
    const changedItem = updatedMenuItems.find(i => i.id === itemId);
    toast({
      title: "Availability Updated",
      description: `${changedItem?.name} is now ${availability === 'available' ? 'available' : 'sold out'}.`,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Menu Item Availability</CardTitle>
        <CardDescription>
          Toggle items to mark them as available or sold out. This will be reflected in the waitstaff's ordering screen.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Menu Item</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Current Status</TableHead>
              <TableHead className="text-right">Set Availability (Available/Sold Out)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {menuItems.map(item => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.name}</TableCell>
                <TableCell>{item.category}</TableCell>
                <TableCell>
                  <Badge
                    variant={item.availability === 'available' ? "default" : "destructive"}
                    className={cn(item.availability === 'available' && "bg-green-600")}
                  >
                    {item.availability === 'available' ? "Available" : "Sold Out"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                    <Switch
                        checked={item.availability === 'available'}
                        onCheckedChange={(checked) => handleAvailabilityChange(item.id, checked)}
                        aria-label={`Toggle availability for ${item.name}`}
                    />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

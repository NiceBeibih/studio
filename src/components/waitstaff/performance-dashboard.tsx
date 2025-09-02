
"use client";

import { useState, useEffect, useMemo } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { dataManager, type Order, type MenuItem } from '@/lib/data';
import { ClipboardList, DollarSign, Star, TrendingUp } from 'lucide-react';
import { Badge } from '../ui/badge';

export default function PerformanceDashboard() {
  const [username, setUsername] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

  useEffect(() => {
    const user = localStorage.getItem('username');
    setUsername(user);
    if (user) {
        setOrders(dataManager.orders.filter(o => o.createdBy === user && o.status === 'closed'));
    }
    setMenuItems(dataManager.menuItems);
  }, []);

  const totalRevenue = useMemo(() => orders.reduce((sum, order) => sum + order.total, 0), [orders]);
  const totalOrders = orders.length;
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const salesByDay = useMemo(() => {
    const salesMap = new Map<string, number>();
    orders.forEach(order => {
      const day = new Date(order.createdAt).toLocaleDateString('en-CA');
      salesMap.set(day, (salesMap.get(day) || 0) + order.total);
    });
    return Array.from(salesMap.entries())
      .map(([date, sales]) => ({ date, sales }))
      .sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-30); // Last 30 days
  }, [orders]);

  const topItems = useMemo(() => {
    const itemMap = new Map<string, { quantity: number; revenue: number }>();
    orders.forEach(order => {
      order.items.forEach(item => {
        const stats = itemMap.get(item.menuItemId) || { quantity: 0, revenue: 0 };
        stats.quantity += item.quantity;
        stats.revenue += item.price * item.quantity;
        itemMap.set(item.menuItemId, stats);
      });
    });

    return Array.from(itemMap.entries())
      .map(([menuItemId, data]) => ({
        menuItemId,
        name: menuItems.find(m => m.id === menuItemId)?.name || 'Unknown',
        ...data
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [orders, menuItems]);

  if (!username) {
      return <p>Loading...</p>
  }

  return (
    <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
             <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Penjualan Anda</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">Rp{totalRevenue.toLocaleString('id-ID')}</div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Pesanan Ditangani</CardTitle>
                <ClipboardList className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">{totalOrders}</div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Rata-rata per Pesanan</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-2xl font-bold">Rp{averageOrderValue.toLocaleString('id-ID')}</div>
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Item Terlaris Anda</CardTitle>
                <Star className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                <div className="text-xl font-bold">{topItems[0]?.name || 'N/A'}</div>
                </CardContent>
            </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-5">
            <Card className="md:col-span-3">
                <CardHeader>
                    <CardTitle>Penjualan Harian Anda</CardTitle>
                    <CardDescription>Grafik penjualan Anda selama 30 hari terakhir.</CardDescription>
                </CardHeader>
                <CardContent className="h-[300px] w-full">
                     <ResponsiveContainer>
                        <AreaChart data={salesByDay} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <defs>
                                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="date" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => new Date(val).toLocaleDateString('id-ID', { day: 'numeric', month: 'short'})} />
                            <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `Rp${(Number(value)/1000).toFixed(0)}k`} />
                            <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))" }} formatter={(value: number) => `Rp${value.toLocaleString('id-ID')}`} />
                            <Area type="monotone" dataKey="sales" name="Penjualan" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorSales)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
            <Card className="md:col-span-2">
                <CardHeader>
                    <CardTitle>Top 5 Item Terlaris</CardTitle>
                    <CardDescription>Item yang paling banyak Anda jual berdasarkan pendapatan.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Item</TableHead>
                                <TableHead className="text-right">Pendapatan</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {topItems.map(item => (
                                <TableRow key={item.menuItemId}>
                                    <TableCell className="font-medium">{item.name}</TableCell>
                                    <TableCell className="text-right">Rp{item.revenue.toLocaleString('id-ID')}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}

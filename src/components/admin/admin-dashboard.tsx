
"use client";

import { useState, useEffect, useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis, LineChart, Line } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { dataManager, type Order } from '@/lib/data';
import { Users, ClipboardList, Utensils, DollarSign, Activity } from 'lucide-react';
import { Badge } from '../ui/badge';

type WaitstaffStats = {
  name: string;
  totalSales: number;
  orderCount: number;
};

export default function AdminDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [waitstaffUsers, setWaitstaffUsers] = useState<string[]>([]);

  useEffect(() => {
    const allOrders = dataManager.orders;
    const allUsers = dataManager.userManager.users;
    setOrders(allOrders);
    setWaitstaffUsers(allUsers.filter(u => u.role === 'waitstaff').map(u => u.username));
  }, []);

  const closedOrders = useMemo(() => orders.filter(o => o.status === 'closed'), [orders]);

  const totalRevenue = useMemo(() => closedOrders.reduce((sum, order) => sum + order.total, 0), [closedOrders]);
  const totalTransactions = closedOrders.length;
  const totalDineIn = useMemo(() => closedOrders.filter(o => !o.table.toLowerCase().includes('takeaway')).length, [closedOrders]);
  const totalTakeaway = useMemo(() => closedOrders.filter(o => o.table.toLowerCase().includes('takeaway')).length, [closedOrders]);
  
  const salesByDay = useMemo(() => {
    const salesMap = new Map<string, number>();
    closedOrders.forEach(order => {
      const day = new Date(order.createdAt).toLocaleDateString('en-CA'); // YYYY-MM-DD
      salesMap.set(day, (salesMap.get(day) || 0) + order.total);
    });
    return Array.from(salesMap.entries())
      .map(([date, sales]) => ({ date, sales }))
      .sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [closedOrders]);

  const waitstaffPerformance = useMemo(() => {
    const stats: Record<string, { totalSales: number; orderCount: number }> = {};
    
    waitstaffUsers.forEach(username => {
        stats[username] = { totalSales: 0, orderCount: 0 };
    });

    closedOrders.forEach(order => {
      if (order.createdBy && stats[order.createdBy]) {
        stats[order.createdBy].totalSales += order.total;
        stats[order.createdBy].orderCount += 1;
      }
    });

    return Object.entries(stats)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.totalSales - a.totalSales);
  }, [closedOrders, waitstaffUsers]);

  const recentOrders = useMemo(() => {
    return orders
        .filter(o => o.status !== 'closed')
        .sort((a,b) => b.updatedAt.getTime() - a.updatedAt.getTime())
        .slice(0, 5);
  }, [orders]);

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {/* Stat Cards */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Pendapatan</CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">Rp{totalRevenue.toLocaleString('id-ID')}</div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Transaksi</CardTitle>
          <ClipboardList className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalTransactions}</div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Dine-In</CardTitle>
          <Utensils className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalDineIn}</div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Takeaway</CardTitle>
          <Users className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalTakeaway}</div>
        </CardContent>
      </Card>

      {/* Main Content Grid */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Grafik Penjualan Harian</CardTitle>
        </CardHeader>
        <CardContent className="h-[300px] w-full">
            <ResponsiveContainer>
                <LineChart data={salesByDay} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `Rp${(Number(value)/1000).toFixed(0)}k`} />
                    <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))" }} formatter={(value: number) => `Rp${value.toLocaleString('id-ID')}`} />
                    <Line type="monotone" dataKey="sales" name="Penjualan" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                </LineChart>
            </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Peringkat Performa Pramusaji</CardTitle>
          <CardDescription>Berdasarkan total penjualan yang ditangani.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pramusaji</TableHead>
                <TableHead className="text-right">Jumlah Pesanan</TableHead>
                <TableHead className="text-right">Total Penjualan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {waitstaffPerformance.map(staff => (
                <TableRow key={staff.name}>
                  <TableCell className="font-medium">{staff.name}</TableCell>
                  <TableCell className="text-right">{staff.orderCount}</TableCell>
                  <TableCell className="text-right">Rp{staff.totalSales.toLocaleString('id-ID')}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle>Aktivitas Pesanan Terbaru</CardTitle>
        </CardHeader>
        <CardContent>
           <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Meja</TableHead>
                <TableHead>Pelanggan</TableHead>
                <TableHead>Status Dapur</TableHead>
                <TableHead>Pramusaji</TableHead>
                <TableHead className="text-right">Total Item</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentOrders.map(order => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.table}</TableCell>
                  <TableCell>{order.customer.name}</TableCell>
                  <TableCell>
                    <Badge variant={order.kitchenStatus === 'ready' ? 'default' : 'secondary'} className={order.kitchenStatus === 'ready' ? 'bg-green-600' : ''}>
                      {order.kitchenStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>{order.createdBy}</TableCell>
                  <TableCell className="text-right">{order.items.length}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

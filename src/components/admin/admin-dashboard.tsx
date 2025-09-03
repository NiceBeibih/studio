
"use client";

import { useState, useEffect, useMemo } from 'react';
import { Line, LineChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { dataManager, type Order } from '@/lib/data';
import { Users, ClipboardList, Utensils, DollarSign, Target, CalendarDays, TrendingUp } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { useToast } from '@/hooks/use-toast';

export default function AdminDashboard() {
  const { toast } = useToast();
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [waitstaffUsers, setWaitstaffUsers] = useState<string[]>([]);
  const [salesTarget, setSalesTarget] = useState<number>(dataManager.salesTarget);
  const [targetInput, setTargetInput] = useState<string>(dataManager.salesTarget.toString());

  useEffect(() => {
    // Combine historical and current orders for a complete view
    const combinedOrders = [...dataManager.historicalOrders, ...dataManager.orders];
    const allUsers = dataManager.userManager.users;
    setAllOrders(combinedOrders);
    setWaitstaffUsers(allUsers.filter(u => u.role === 'waitstaff').map(u => u.username));
    setSalesTarget(dataManager.salesTarget);
    setTargetInput(dataManager.salesTarget.toString());
  }, []);

  const {
    monthlyRevenue,
    closedOrdersThisMonth,
    totalTransactions,
    totalDineIn,
    totalTakeaway,
    salesByDay,
    waitstaffPerformance,
    recentLiveOrders
  } = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const ordersThisMonth = allOrders.filter(o => {
        const orderDate = new Date(o.createdAt);
        return orderDate >= startOfMonth && orderDate <= endOfMonth;
    });

    const liveOrders = dataManager.orders.filter(o => o.status !== 'closed');

    const closedOrders = ordersThisMonth.filter(o => o.status === 'closed');
    const revenue = closedOrders.reduce((sum, order) => sum + order.total, 0);
    const transactions = closedOrders.length;
    const dineIn = closedOrders.filter(o => !o.table.toLowerCase().includes('takeaway')).length;
    const takeaway = closedOrders.filter(o => o.table.toLowerCase().includes('takeaway')).length;
    
    const salesMap = new Map<string, number>();
    closedOrders.forEach(order => {
      const day = new Date(order.createdAt).toLocaleDateString('en-CA'); // YYYY-MM-DD
      salesMap.set(day, (salesMap.get(day) || 0) + order.total);
    });
    const dailySales = Array.from(salesMap.entries())
      .map(([date, sales]) => ({ date, sales }))
      .sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const perfStats: Record<string, { totalSales: number; orderCount: number }> = {};
    waitstaffUsers.forEach(username => {
        perfStats[username] = { totalSales: 0, orderCount: 0 };
    });
    closedOrders.forEach(order => {
      if (order.createdBy && perfStats[order.createdBy]) {
        perfStats[order.createdBy].totalSales += order.total;
        perfStats[order.createdBy].orderCount += 1;
      }
    });
    const perf = Object.entries(perfStats)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.totalSales - a.totalSales);

    const recentLive = liveOrders.sort((a,b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 5);

    return {
        monthlyRevenue: revenue,
        closedOrdersThisMonth: closedOrders,
        totalTransactions: transactions,
        totalDineIn: dineIn,
        totalTakeaway: takeaway,
        salesByDay: dailySales,
        waitstaffPerformance: perf,
        recentLiveOrders: recentLive,
    };
  }, [allOrders, waitstaffUsers]);

  const targetProgress = useMemo(() => (monthlyRevenue / salesTarget) * 100, [monthlyRevenue, salesTarget]);
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const currentDayOfMonth = new Date().getDate();
  const projectedRevenue = (monthlyRevenue / currentDayOfMonth) * daysInMonth;
  const avgDailyRevenue = currentDayOfMonth > 0 ? monthlyRevenue / currentDayOfMonth : 0;

  const handleSetTarget = () => {
    const newTarget = parseFloat(targetInput);
    if (!isNaN(newTarget) && newTarget > 0) {
        dataManager.setSalesTarget(newTarget);
        setSalesTarget(newTarget);
        toast({ title: "Sukses", description: "Target penjualan bulanan telah diperbarui." });
    } else {
        toast({ title: "Gagal", description: "Masukkan angka target yang valid.", variant: "destructive" });
    }
  };


  return (
    <div className="grid gap-6">
      {/* Sales Target Card */}
      <Card>
        <CardHeader>
            <CardTitle className="flex items-center gap-2">
                <Target className="w-6 h-6"/>
                Target Penjualan Bulanan
            </CardTitle>
            <CardDescription>
                Atur dan lacak target pendapatan bulanan Anda. Saat ini untuk bulan: {new Date().toLocaleString('id-ID', { month: 'long', year: 'numeric' })}
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className='flex flex-col md:flex-row gap-4'>
                <div className='flex-1 space-y-2'>
                    <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold">Rp{monthlyRevenue.toLocaleString('id-ID')}</span>
                        <span className="text-muted-foreground">/ Rp{salesTarget.toLocaleString('id-ID')}</span>
                    </div>
                    <Progress value={targetProgress} className="w-full" />
                </div>
                <div className='flex items-center gap-2'>
                    <Input 
                        type="number" 
                        value={targetInput}
                        onChange={(e) => setTargetInput(e.target.value)}
                        placeholder="Set target baru"
                        className="max-w-[200px]"
                    />
                    <Button onClick={handleSetTarget}>Atur</Button>
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm pt-4 border-t">
                <div className="flex items-center gap-2">
                    <CalendarDays className="w-5 h-5 text-muted-foreground"/>
                    <div>
                        <p className="font-semibold">Pendapatan Rata-Rata Harian</p>
                        <p>Rp{avgDailyRevenue.toLocaleString('id-ID', { maximumFractionDigits: 0 })}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-muted-foreground"/>
                    <div>
                        <p className="font-semibold">Proyeksi Pendapatan Bulanan</p>
                        <p>Rp{projectedRevenue.toLocaleString('id-ID', { maximumFractionDigits: 0 })}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                     <Target className="w-5 h-5 text-muted-foreground"/>
                    <div>
                        <p className="font-semibold">Pencapaian Target</p>
                        <p>{targetProgress.toFixed(2)}%</p>
                    </div>
                </div>
            </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Stat Cards */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pendapatan (Bulan Ini)</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Rp{monthlyRevenue.toLocaleString('id-ID')}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Transaksi (Bulan Ini)</CardTitle>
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
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
        <Card className="lg:col-span-3">
            <CardHeader>
                <CardTitle>Grafik Penjualan Harian (Bulan Ini)</CardTitle>
            </CardHeader>
            <CardContent className="h-[300px] w-full">
                <ResponsiveContainer>
                    <LineChart data={salesByDay} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => new Date(value).getDate().toString()} />
                        <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `Rp${(Number(value)/1000000).toFixed(1)}jt`} />
                        <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))" }} formatter={(value: number) => `Rp${value.toLocaleString('id-ID')}`} />
                        <Line type="monotone" dataKey="sales" name="Penjualan" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                    </LineChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>

        <Card className="lg:col-span-2">
            <CardHeader>
            <CardTitle>Peringkat Performa Pramusaji</CardTitle>
            <CardDescription>Berdasarkan total penjualan bulan ini.</CardDescription>
            </CardHeader>
            <CardContent>
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>Pramusaji</TableHead>
                    <TableHead className="text-right">Total Penjualan</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {waitstaffPerformance.map(staff => (
                    <TableRow key={staff.name}>
                    <TableCell className="font-medium">{staff.name}</TableCell>
                    <TableCell className="text-right">Rp{staff.totalSales.toLocaleString('id-ID')}</TableCell>
                    </TableRow>
                ))}
                </TableBody>
            </Table>
            </CardContent>
        </Card>
      </div>
      
       <Card>
        <CardHeader>
          <CardTitle>Aktivitas Pesanan Terbaru (Live)</CardTitle>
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
              {recentLiveOrders.length > 0 ? recentLiveOrders.map(order => (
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
              )) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">Tidak ada pesanan aktif saat ini.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

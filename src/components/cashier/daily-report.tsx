"use client";

import { useMemo } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Order, MenuItem } from '@/lib/data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function DailyReport({ allOrders, menuItems }: { allOrders: Order[], menuItems: MenuItem[] }) {
    const closedOrders = useMemo(() => allOrders.filter(o => o.status === 'closed'), [allOrders]);
    const totalRevenue = useMemo(() => closedOrders.reduce((acc, order) => acc + order.total, 0), [closedOrders]);
    const totalTransactions = closedOrders.length;
    const averageOrderValue = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

    const salesByHour = useMemo(() => {
        const hours = Array.from({ length: 24 }, (_, i) => ({ hour: `${i}:00`, sales: 0 }));
        closedOrders.forEach(order => {
            const hour = new Date(order.createdAt).getHours();
            hours[hour].sales += order.total;
        });
        return hours.filter((_, i) => i >= 8 && i <= 22); // Filter for typical business hours
    }, [closedOrders]);

    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader><CardTitle>Total Pendapatan</CardTitle></CardHeader>
                    <CardContent><p className="text-3xl font-bold">Rp{totalRevenue.toLocaleString('id-ID')}</p></CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>Total Transaksi</CardTitle></CardHeader>
                    <CardContent><p className="text-3xl font-bold">{totalTransactions}</p></CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>Rata-rata Nilai Pesanan</CardTitle></CardHeader>
                    <CardContent><p className="text-3xl font-bold">Rp{averageOrderValue.toLocaleString('id-ID')}</p></CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader><CardTitle>Penjualan per Jam</CardTitle></CardHeader>
                <CardContent className="h-[300px] w-full">
                    <ResponsiveContainer>
                        <AreaChart data={salesByHour} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <defs>
                                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="hour" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `Rp${Number(value).toLocaleString('id-ID')}`} />
                            <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))" }} formatter={(value: number) => `Rp${value.toLocaleString('id-ID')}`} />
                            <Area type="monotone" dataKey="sales" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorSales)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            <Card>
                <CardHeader><CardTitle>Transaksi Selesai</CardTitle></CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>ID Pesanan</TableHead>
                                <TableHead>Meja</TableHead>
                                <TableHead>Waktu</TableHead>
                                <TableHead className="text-right">Jumlah</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {closedOrders.map(order => (
                                <TableRow key={order.id}>
                                    <TableCell>{order.id}</TableCell>
                                    <TableCell>{order.table}</TableCell>
                                    <TableCell>{new Date(order.createdAt).toLocaleTimeString()}</TableCell>
                                    <TableCell className="text-right font-medium">Rp{order.total.toLocaleString('id-ID')}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

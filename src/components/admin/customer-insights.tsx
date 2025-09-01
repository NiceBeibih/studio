"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { customerData } from "@/lib/data";

export default function CustomerInsights() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Customer Insights</CardTitle>
        <CardDescription>New vs. Repeat Customers Over Time</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={customerData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" stroke="hsl(var(--foreground))" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="hsl(var(--foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  borderColor: "hsl(var(--border))",
                  color: "hsl(var(--card-foreground))",
                  borderRadius: "var(--radius)",
                }}
              />
              <Legend wrapperStyle={{fontSize: "14px"}}/>
              <Bar
                dataKey="repeat"
                stackId="a"
                fill="hsl(var(--primary))"
                name="Repeat Customers"
                radius={[4, 4, 0, 0]}
                activeBar={<Rectangle fill="hsla(var(--primary), 0.8)" />}
              />
              <Bar
                dataKey="new"
                stackId="a"
                fill="hsl(var(--chart-2))"
                name="New Customers"
                radius={[4, 4, 0, 0]}
                 activeBar={<Rectangle fill="hsla(var(--chart-2), 0.8)" />}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

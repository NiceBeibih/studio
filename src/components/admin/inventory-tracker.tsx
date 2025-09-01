"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { updateStockLevels, type UpdateStockLevelsOutput } from "@/ai/flows/realtime-inventory-updates";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Info } from "lucide-react";
import { dataManager, type InventoryItem } from "@/lib/data";

const formSchema = z.object({
  transactionDetails: z.string().min(10, "Please provide more details about the transaction."),
});

export default function InventoryTracker() {
  const [inventory, setInventory] = useState(dataManager.inventoryItems);
  const [isLoading, setIsLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<UpdateStockLevelsOutput | null>(null);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      transactionDetails: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    setError(null);
    setAiResponse(null);
    try {
      const response = await updateStockLevels(values);
      setAiResponse(response);
      // In a real app, you'd re-fetch inventory data here.
      // For simulation, we can just show the AI's summary.
    } catch (e) {
      setError("Failed to get update from AI. Please try again.");
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid md:grid-cols-3 gap-8">
      <div className="md:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Current Stock Levels</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Current Stock</TableHead>
                  <TableHead>Unit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventory.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{item.category}</TableCell>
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
        <Card>
          <CardHeader>
            <CardTitle>Update Stock via Transaction</CardTitle>
            <CardDescription>
              Enter sales data to get an AI-powered inventory update summary.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="transactionDetails"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Transaction Details</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="e.g., 'Sold 2x Margherita Pizza, 1x Iced Tea'"
                          className="resize-none"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={isLoading} className="w-full">
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Generate Update Summary
                </Button>
              </form>
            </Form>

            {aiResponse && (
              <Alert className="mt-6 bg-green-50 border-green-200">
                <Info className="h-4 w-4 text-green-700" />
                <AlertTitle className="text-green-800">AI Update Summary</AlertTitle>
                <AlertDescription className="text-green-700">
                  {aiResponse.updatedInventory}
                </AlertDescription>
              </Alert>
            )}
             {error && (
              <Alert variant="destructive" className="mt-6">
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PlusCircle, Trash, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { dataManager, type TableData } from "@/lib/data";

const formSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Name must be at least 2 characters."),
});

type TableFormValues = z.infer<typeof formSchema>;

export default function TableManager() {
  const [tables, setTables] = useState<TableData[]>(dataManager.tables);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<TableData | null>(null);
  const { toast } = useToast();

  const form = useForm<TableFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
    },
  });
  
  const refreshStateFromDataManager = () => {
    setTables([...dataManager.tables]);
  }

  const onSubmit = (data: TableFormValues) => {
    // Admin only manages standard tables
    const newTable: TableData = {
      id: data.id || `table-${new Date().getTime()}`,
      name: data.name,
      type: "standard",
    };

    if (editingTable) {
      dataManager.tables = dataManager.tables.map((table) => (table.id === editingTable.id ? newTable : table));
      toast({ title: "Success", description: "Table updated." });
    } else {
      dataManager.tables.push(newTable);
      toast({ title: "Success", description: "New table added." });
    }
    
    refreshStateFromDataManager();
    handleCloseForm();
  };

  const handleOpenForm = (table: TableData | null = null) => {
    setEditingTable(table);
    if (table) {
      form.reset({
        id: table.id,
        name: table.name,
      });
    } else {
      form.reset({
        name: "",
      });
    }
    setIsFormOpen(true);
  };
  
  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingTable(null);
    form.reset();
  };

  const handleDeleteTable = (id: string) => {
    dataManager.tables = dataManager.tables.filter((table) => table.id !== id);
    refreshStateFromDataManager();
    toast({ title: "Success", description: "Table deleted." });
  };
  
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Table List (Standard)</CardTitle>
        <Button onClick={() => handleOpenForm()}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add Table
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tables.filter(t => t.type === 'standard').map((table) => (
              <TableRow key={table.id}>
                <TableCell>{table.name}</TableCell>
                <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => handleOpenForm(table)}>
                        <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteTable(table.id)}>
                        <Trash className="h-4 w-4 text-destructive" />
                    </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingTable ? "Edit" : "Add"} Table</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem><FormLabel>Table Name</FormLabel><FormControl><Input {...field} placeholder="e.g., Table 13 or VIP Room" /></FormControl><FormMessage /></FormItem>
                )} />
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={handleCloseForm}>Cancel</Button>
                <Button type="submit">Save</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

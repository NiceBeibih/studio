
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PlusCircle, Trash, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { dataManager, type SideDish } from "@/lib/data";

const formSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Name must be at least 2 characters."),
});

type SideDishFormValues = z.infer<typeof formSchema>;

export default function SideDishManager() {
  const [sideDishes, setSideDishes] = useState<SideDish[]>(dataManager.steakSideDishes);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSideDish, setEditingSideDish] = useState<SideDish | null>(null);
  const { toast } = useToast();

  const form = useForm<SideDishFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
    },
  });

  const refreshState = () => {
    setSideDishes([...dataManager.steakSideDishes]);
  };

  const onSubmit = (data: SideDishFormValues) => {
    if (editingSideDish) {
      dataManager.steakSideDishes = dataManager.steakSideDishes.map((sd) =>
        sd.id === editingSideDish.id ? { ...sd, name: data.name } : sd
      );
      toast({ title: "Success", description: "Side dish updated." });
    } else {
      const newSideDish: SideDish = {
        id: `sd-${Date.now()}`,
        name: data.name,
      };
      dataManager.steakSideDishes.push(newSideDish);
      toast({ title: "Success", description: "New side dish added." });
    }
    
    refreshState();
    handleCloseForm();
  };

  const handleOpenForm = (item: SideDish | null = null) => {
    setEditingSideDish(item);
    if (item) {
      form.reset(item);
    } else {
      form.reset({ name: "" });
    }
    setIsFormOpen(true);
  };
  
  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingSideDish(null);
    form.reset();
  };

  const handleDeleteItem = (id: string) => {
    dataManager.steakSideDishes = dataManager.steakSideDishes.filter((sd) => sd.id !== id);
    refreshState();
    toast({ title: "Success", description: "Side dish deleted." });
  };
  
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>Side Dish List</CardTitle>
                <CardDescription>Manage all available side dishes for steak menus.</CardDescription>
            </div>
            <Button onClick={() => handleOpenForm()}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add Side Dish
            </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Desktop View */}
        <div className="hidden md:block">
            <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {sideDishes.map((item) => (
                    <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-right">
                            <Button variant="ghost" size="icon" onClick={() => handleOpenForm(item)}>
                                <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDeleteItem(item.id)}>
                                <Trash className="h-4 w-4 text-destructive" />
                            </Button>
                        </TableCell>
                    </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>

        {/* Mobile View */}
        <div className="block md:hidden space-y-3">
            {sideDishes.map((item) => (
                <div key={item.id} className="flex justify-between items-center p-4 border rounded-lg">
                    <p className="font-medium">{item.name}</p>
                    <div>
                        <Button variant="ghost" size="icon" onClick={() => handleOpenForm(item)}>
                            <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteItem(item.id)}>
                            <Trash className="h-4 w-4 text-destructive" />
                        </Button>
                    </div>
                </div>
            ))}
        </div>
      </CardContent>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingSideDish ? "Edit" : "Add"} Side Dish</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem><FormLabel>Side Dish Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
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


"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PlusCircle, Trash, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { dataManager } from "@/lib/data";
import type { User, Role } from "@/lib/auth";

const formSchema = z.object({
  id: z.string().optional(),
  username: z.string().min(3, "Username must be at least 3 characters."),
  role: z.enum(["waitstaff", "cashier", "stock-keeper-kitchen", "stock-keeper-floor", "stock-keeper-facility", "stock-keeper-factory", "quality-control-kitchen"]),
  password: z.string().min(3, "Password must be at least 3 characters."),
});

type UserFormValues = z.infer<typeof formSchema>;

const roleDisplayNames: Record<Role, string> = {
    'admin': 'Admin',
    'waitstaff': 'Pramusaji',
    'cashier': 'Kasir',
    'stock-keeper-kitchen': 'Penjaga Stok (Dapur)',
    'stock-keeper-floor': 'Penjaga Stok (Lantai)',
    'stock-keeper-facility': 'Penjaga Stok (Fasilitas)',
    'stock-keeper-factory': 'Penjaga Stok (Pabrik)',
    'quality-control-kitchen': 'Kontrol Kualitas (Dapur)',
}

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>(dataManager.userManager.users);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const { toast } = useToast();

  const form = useForm<UserFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      role: "waitstaff",
      password: "",
    },
  });

  const onSubmit = (data: UserFormValues) => {
    if (editingUser) {
      const updatedUser: User = { ...editingUser, ...data, role: data.role as Role };
      const newUsers = users.map((user) => (user.id === editingUser.id ? updatedUser : user));
      setUsers(newUsers);
      dataManager.userManager.users = newUsers;
      toast({ title: "Success", description: "User updated." });
    } else {
      const newUser: User = {
        id: `user-${new Date().getTime()}`,
        ...data,
        role: data.role as Role
      };
      const newUsers = [...users, newUser];
      setUsers(newUsers);
      dataManager.userManager.users = newUsers;
      toast({ title: "Success", description: "New user created." });
    }
    handleCloseForm();
  };

  const handleOpenForm = (user: User | null = null) => {
    setEditingUser(user);
    if (user) {
      form.reset({
        id: user.id,
        username: user.username,
        role: user.role as UserFormValues['role'],
        password: user.password,
      });
    } else {
      form.reset({
        username: "",
        role: "waitstaff",
        password: "",
      });
    }
    setIsFormOpen(true);
  };
  
  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingUser(null);
    form.reset();
  };

  const handleDeleteUser = (id: string) => {
    if (id === 'admin') {
        toast({ title: "Error", description: "Cannot delete admin user.", variant: "destructive" });
        return;
    }
    const newUsers = users.filter((user) => user.id !== id);
    setUsers(newUsers);
    dataManager.userManager.users = newUsers;
    toast({ title: "Success", description: "User deleted." });
  };
  
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>User Accounts</CardTitle>
        <Button onClick={() => handleOpenForm()}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add User
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Username</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.username}</TableCell>
                <TableCell className="capitalize">{roleDisplayNames[user.role]}</TableCell>
                <TableCell className="text-right">
                    {user.role !== 'admin' && (
                        <>
                        <Button variant="ghost" size="icon" onClick={() => handleOpenForm(user)}>
                            <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteUser(user.id)}>
                            <Trash className="h-4 w-4 text-destructive" />
                        </Button>
                        </>
                    )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingUser ? "Edit" : "Add"} User</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <FormField control={form.control} name="username" render={({ field }) => (
                  <FormItem><FormLabel>Username</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="password" render={({ field }) => (
                  <FormItem><FormLabel>Password</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="role" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="waitstaff">Pramusaji</SelectItem>
                            <SelectItem value="cashier">Kasir</SelectItem>
                            <SelectItem value="stock-keeper-kitchen">Penjaga Stok (Dapur)</SelectItem>
                            <SelectItem value="stock-keeper-floor">Penjaga Stok (Lantai)</SelectItem>
                            <SelectItem value="stock-keeper-facility">Penjaga Stok (Fasilitas)</SelectItem>
                            <SelectItem value="stock-keeper-factory">Penjaga Stok (Pabrik)</SelectItem>
                            <SelectItem value="quality-control-kitchen">Kontrol Kualitas (Dapur)</SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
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

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { authenticateUser } from "@/lib/auth";

type Role = "admin" | "waitstaff" | "cashier";

export default function LoginPage() {
  const [role, setRole] = useState<Role | "">("");
  const [password, setPassword] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
    localStorage.removeItem("userRole");
  }, []);

  const handleLogin = () => {
    if (role && password) {
      if (authenticateUser(role, password)) {
        localStorage.setItem("userRole", role);
        router.push(`/${role}`);
      } else {
        toast({
          title: "Login Failed",
          description: "Invalid role or password.",
          variant: "destructive",
        });
      }
    }
  };

  if (!isMounted) {
    return null; // or a loading spinner
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-full max-w-sm mx-4">
        <CardHeader className="text-center">
          <div className="flex justify-center items-center mb-4">
            <Utensils className="h-10 w-10 text-primary" />
          </div>
          <CardTitle className="text-3xl font-headline">SwiftPOS</CardTitle>
          <CardDescription>Welcome back! Please select your role to login.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="role" className="font-body">Role</Label>
            <Select onValueChange={(value: Role) => setRole(value)} value={role}>
              <SelectTrigger id="role" className="w-full">
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="waitstaff">Waitstaff</SelectItem>
                <SelectItem value="cashier">Cashier</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input 
              id="password" 
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyUp={(e) => e.key === 'Enter' && handleLogin()}
             />
          </div>
        </CardContent>
        <CardFooter>
          <Button className="w-full" onClick={handleLogin} disabled={!role || !password}>
            Login
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { authenticateUser } from "@/lib/auth";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    // Clear any existing session data when the login page loads
    localStorage.removeItem("userRole");
    localStorage.removeItem("username");
  }, []);

  const handleLogin = async () => {
    if (!username || !password) return;
    
    setIsLoading(true);

    const authenticatedUser = await authenticateUser(username, password);
    if (authenticatedUser) {
      localStorage.setItem("userRole", authenticatedUser.role);
      localStorage.setItem("username", authenticatedUser.username);
      
      let targetPath = `/${authenticatedUser.role}`;

      // Handle special routing cases
      if (authenticatedUser.role.startsWith('stock-keeper')) {
        targetPath = '/stock-keeper';
      } else if (authenticatedUser.role.startsWith('quality-control')) {
        targetPath = '/quality-control/kitchen';
      }
      
      router.push(targetPath);

    } else {
      toast({
        title: "Login Failed",
        description: "Invalid username or password.",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-full max-w-sm mx-4">
        <CardHeader className="text-center">
          <div className="flex justify-center items-center mb-4">
            <Utensils className="h-10 w-10 text-primary" />
          </div>
          <CardTitle className="text-3xl font-headline">IjoPOS</CardTitle>
          <CardDescription>Welcome back! Please enter your credentials.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input 
              id="username" 
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyUp={(e) => e.key === 'Enter' && handleLogin()}
              disabled={isLoading}
             />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input 
              id="password" 
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyUp={(e) => e.key === 'Enter' && handleLogin()}
              disabled={isLoading}
             />
          </div>
        </CardContent>
        <CardFooter>
          <Button className="w-full" onClick={handleLogin} disabled={!username || !password || isLoading}>
            {isLoading ? "Logging in..." : "Login"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

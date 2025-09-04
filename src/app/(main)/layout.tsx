

"use client";

import { useState, useEffect, type ReactNode, Fragment } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Armchair,
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Printer,
  Utensils,
  Users,
  Warehouse,
  Package,
  CheckCircle2,
  FileText,
  ShoppingCart,
  CalendarClock,
  Clock,
  TrendingUp,
  ClipboardCheck,
  CookingPot,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { Role } from "@/lib/auth";
import { format } from "date-fns";
import { id } from 'date-fns/locale';
import { cn } from "@/lib/utils";

type NavRole = 'admin' | 'waitstaff' | 'cashier' | 'stock-keeper' | 'quality-control-kitchen';

const navItems: Record<NavRole, { href: string; label: string; icon: ReactNode }[]> = {
  admin: [
    { href: "/admin", label: "Dashboard", icon: <LayoutDashboard className="w-5 h-5" /> },
    { href: "/admin/menu", label: "Menu", icon: <Utensils className="w-5 h-5" /> },
    { href: "/admin/inventory", label: "Inventory", icon: <Warehouse className="w-5 h-5" /> },
    { href: "/admin/purchasing", label: "Purchasing", icon: <ShoppingCart className="w-5 h-5" /> },
    { href: "/admin/tables", label: "Tables", icon: <Armchair className="w-5 h-5" /> },
    { href: "/admin/users", label: "Users", icon: <Users className="w-5 h-5" /> },
    { href: "/admin/reports", label: "Reports", icon: <FileText className="w-5 h-5" /> },
    { href: "/admin/settings", label: "Settings", icon: <Settings className="w-5 h-5" /> },
  ],
  waitstaff: [
    { href: "/waitstaff", label: "Orders", icon: <ClipboardList className="w-5 h-5" /> },
    { href: "/waitstaff/reservations", label: "Reservations", icon: <CalendarClock className="w-5 h-5" /> },
    { href: "/waitstaff/performance", label: "Performance", icon: <TrendingUp className="w-5 h-5" /> },
  ],
  cashier: [
    { href: "/cashier/billing", label: "Billing", icon: <Printer className="w-5 h-5" /> },
    { href: "/cashier/reservations", label: "Reservations", icon: <CalendarClock className="w-5 h-5" /> },
    { href: "/cashier/reports", label: "Reports", icon: <BarChart3 className="w-5 h-5" /> },
  ],
  'stock-keeper': [
      { href: "/stock-keeper", label: "Stock Management", icon: <Package className="w-5 h-5" /> },
  ],
  'quality-control-kitchen': [
      { href: "/quality-control/kitchen", label: "Active Orders", icon: <CheckCircle2 className="w-5 h-5" /> },
      { href: "/quality-control/kitchen/completed", label: "Completed Orders", icon: <ClipboardCheck className="w-5 h-5" /> },
      { href: "/quality-control/kitchen/availability", label: "Menu Availability", icon: <CookingPot className="w-5 h-5" /> },
  ]
};

const HeaderClock = () => {
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="flex items-center gap-2 bg-primary/10 text-primary px-3 py-1.5 rounded-md text-sm font-medium">
            <Clock className="h-4 w-4" />
            <span>{format(currentTime, 'eeee, dd MMMM yyyy', { locale: id })}</span>
            <span>|</span>
            <span>{format(currentTime, 'HH:mm:ss')}</span>
        </div>
    );
};


const RoleBasedLayout = ({ children }: { children: ReactNode }) => {
  const [userRole, setUserRole] = useState<Role | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const checkSize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkSize();
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, []);
  
  useEffect(() => {
    const role = localStorage.getItem("userRole") as Role;
    if (!role) {
      router.replace("/");
      return;
    }
    
    setUserRole(role);

    let baseRolePath: string;
    let navRole: NavRole;

    if (role.startsWith('stock-keeper')) {
        navRole = 'stock-keeper';
        baseRolePath = `/${navRole}`;
    } else if (role.startsWith('quality-control')) {
        navRole = 'quality-control-kitchen';
        baseRolePath = `/quality-control/kitchen`;
    } else {
        navRole = role as NavRole;
        baseRolePath = `/${navRole}`;
    }

    let allowedPaths = navItems[navRole]?.map((item) => item.href) || [];
    allowedPaths.push(baseRolePath);
    
    // Special cases for root paths that should also be allowed
    if (role === 'admin' && pathname === '/admin') allowedPaths.push('/admin');
    if (role === 'waitstaff' && pathname === '/waitstaff') allowedPaths.push('/waitstaff');
    if (role === 'cashier' && pathname === '/cashier') allowedPaths.push('/cashier', '/cashier/billing');
    if (role.startsWith('stock-keeper') && pathname === '/stock-keeper') allowedPaths.push('/stock-keeper');
    if (role.startsWith('quality-control') && pathname === '/quality-control') allowedPaths.push('/quality-control', '/quality-control/kitchen');

    const isAllowed = allowedPaths.some(p => pathname.startsWith(p));
    
    if (!isAllowed) {
        router.replace(baseRolePath);
    }
  }, [router, pathname]);

  const handleLogout = () => {
    localStorage.removeItem("userRole");
    localStorage.removeItem("username");
    router.replace("/");
  };

  if (!userRole) {
    return (
        <div className="flex items-center justify-center h-screen bg-background">
            <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div>
        </div>
    );
  }

  let navRole: NavRole;
  if (userRole.startsWith('stock-keeper')) {
      navRole = 'stock-keeper';
  } else if (userRole.startsWith('quality-control')) {
      navRole = 'quality-control-kitchen';
  } else {
      navRole = userRole as NavRole;
  }

  const currentNavItems = navItems[navRole] || [];

  const NavContent = () => {
    const navItemsContent = currentNavItems.map((item) => {
        const navButton = (
          <Button
            variant={pathname.startsWith(item.href) ? "secondary" : "ghost"}
            size="icon"
            className={`w-14 h-14 rounded-lg ${pathname.startsWith(item.href) ? 'bg-primary/20 text-primary' : ''}`}
            onClick={() => router.push(item.href)}
          >
            {item.icon}
          </Button>
        );

        if (isMobile) {
            return <Fragment key={item.href}>{navButton}</Fragment>;
        }

        return (
            <Tooltip key={item.href}>
                <TooltipTrigger asChild>{navButton}</TooltipTrigger>
                <TooltipContent side="right">
                    <p>{item.label}</p>
                </TooltipContent>
            </Tooltip>
        );
    });

    const logoutButton = isMobile ? (
        <Button variant="ghost" size="icon" className="w-14 h-14 rounded-lg" onClick={handleLogout}>
            <LogOut className="w-5 h-5" />
        </Button>
    ) : (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="w-14 h-14 rounded-lg" onClick={handleLogout}>
                    <LogOut className="w-5 h-5" />
                </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
                <p>Logout</p>
            </TooltipContent>
        </Tooltip>
    );

    return (
      <>
        <div className="p-4 py-6 border-b flex justify-center">
          <div className="flex items-center gap-2">
            <Utensils className="h-8 w-8 text-primary" />
          </div>
        </div>
        <div className="flex flex-col items-center flex-grow p-4 space-y-2">
          {navItemsContent}
        </div>
        <div className="p-4 mt-auto">
          {logoutButton}
        </div>
      </>
    );
  };


  return (
    <div className="flex h-screen bg-background text-foreground">
        {/* Sidebar */}
        <aside className="hidden md:flex flex-col items-center w-20 bg-card border-r border-border py-4">
           <TooltipProvider>
            <NavContent />
           </TooltipProvider>
        </aside>

        <div className="flex-1 flex flex-col overflow-hidden">
            {/* Top Bar */}
            <header className="flex justify-between items-center p-4 border-b h-16">
                 <div className="md:hidden">
                     <Sheet>
                        <SheetTrigger asChild>
                        <Button variant="outline" size="icon">
                            <Menu className="h-6 w-6" />
                        </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="w-20 p-0 flex flex-col bg-card">
                            <SheetHeader>
                                <SheetTitle className="sr-only">Navigasi Utama</SheetTitle>
                            </SheetHeader>
                            <NavContent />
                        </SheetContent>
                    </Sheet>
                 </div>
                <div className="hidden md:block">
                  {/* Placeholder for potential breadcrumbs or page title */}
                </div>
                <HeaderClock />
            </header>

            <main className="flex-1 overflow-y-auto p-4 md:p-8">{children}</main>
        </div>
    </div>
  );
};

export default RoleBasedLayout;

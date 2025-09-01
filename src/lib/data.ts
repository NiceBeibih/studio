import type { User } from './auth';

export type MenuItemAvailability = "available" | "sold-out";

export type MenuItem = {
  id: string;
  name: string;
  price: number;
  category: string;
  stock: number;
  availability: MenuItemAvailability;
  discount?: {
    percentage: number;
    startDate?: Date;
    endDate?: Date;
  };
};

export type OrderItem = {
  menuItemId: string;
  quantity: number;
  price: number; // Price after discount
  originalPrice: number; // Original price before discount
  discountAmount: number; // Total discount for this line item
};

export type Order = {
  id: string;
  table: string;
  pax: number;
  customer: {
    name: string;
    phone?: string;
    type?: "new" | "repeat";
    location?: string;
  };
  items: OrderItem[];
  status: "open" | "closed" | "reserved";
  subtotal: number;
  tax: number;
  total: number;
  totalDiscount: number;
  createdAt: Date;
  reservationTime?: string;
  reservationDateTime?: Date;
  mergedWith?: string[];
  notes?: string;
};

export type InventoryCategory = 'Kitchen' | 'Floor' | 'Facilities' | 'Factory';

export type InventoryItem = {
  id: string;
  name: string;
  category: InventoryCategory;
  stock: number;
  unit: string;
};

export type InventoryLog = {
    id: string;
    itemId: string;
    type: 'in' | 'out' | 'expired' | 'waste';
    quantity: number;
    timestamp: Date;
    recordedBy: string; // username
}

export type PurchaseRequestItem = {
  itemName: string;
  quantity: number;
  unit: string;
  isCustom: boolean;
};

export type PurchaseRequest = {
  id: string;
  requestedBy: string; // username
  category: InventoryCategory;
  items: PurchaseRequestItem[];
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  notes?: string;
};


export type DailyReportData = {
    id: string;
    date: string;
    generatedAt: string;
    generatedBy: string;
    totalRevenue: number;
    totalTransactions: number;
    totalPax: number;
    totalDiscount: number;
    averageOrderValue: number;
    closedOrders: Order[];
}

const initialMenuItems: MenuItem[] = [
    { id: "1", name: "Margherita Pizza", price: 125000, category: "Main Course", stock: 20, availability: "available" },
    { id: "2", name: "Caesar Salad", price: 75000, category: "Appetizer", stock: 30, availability: "available" },
    { id: "3", name: "Spaghetti Carbonara", price: 110000, category: "Main Course", stock: 15, availability: "available" },
    { id: "4", name: "Tiramisu", price: 65000, category: "Dessert", stock: 25, availability: "available" },
    { id: "5", name: "Iced Tea", price: 25000, category: "Beverage", stock: 50, availability: "available" },
    { id: "6", name: "Garlic Bread", price: 40000, category: "Appetizer", stock: 40, availability: "available", discount: {
        percentage: 10,
        startDate: new Date(new Date().setDate(new Date().getDate() - 2)),
        endDate: new Date(new Date().setDate(new Date().getDate() + 5)),
    }},
];

const initialOrders: Order[] = [
  {
    id: "ORD-1",
    table: "Table 5",
    pax: 2,
    customer: { name: "John Doe", phone: "555-1234", type: "repeat", location: "City Center" },
    items: [
      { menuItemId: "1", quantity: 1, price: 125000, originalPrice: 125000, discountAmount: 0 },
      { menuItemId: "5", quantity: 2, price: 25000, originalPrice: 25000, discountAmount: 0 },
    ],
    status: "open",
    subtotal: 175000,
    tax: 17500,
    total: 192500,
    totalDiscount: 0,
    createdAt: new Date(new Date().setHours(12, 30)),
  },
  {
    id: "ORD-2",
    table: "Table 2",
    pax: 2,
    customer: { name: "Jane Smith", phone: "555-5678", type: "new", location: "Suburbs" },
    items: [{ menuItemId: "3", quantity: 2, price: 110000, originalPrice: 110000, discountAmount: 0 }],
    status: "open",
    subtotal: 220000,
    tax: 22000,
    total: 242000,
    totalDiscount: 0,
    createdAt: new Date(new Date().setHours(13, 15)),
  },
  {
    id: "ORD-3",
    table: "Takeaway 1",
    pax: 1,
    customer: { name: "Peter Jones", phone: "555-9999", type: "repeat", location: "Downtown" },
    items: [
        { menuItemId: '2', quantity: 1, price: 75000, originalPrice: 75000, discountAmount: 0 },
        { menuItemId: '4', quantity: 1, price: 65000, originalPrice: 65000, discountAmount: 0 },
    ],
    status: "closed",
    subtotal: 140000,
    tax: 14000,
    total: 154000,
    totalDiscount: 0,
    createdAt: new Date(new Date().setHours(11, 45)),
  }
];


// In a real application, this data would be in a database.
// For this demo, we'll manage it in-memory.
class UserManager {
  public users: User[];

  constructor() {
    this.users = [
        { id: 'admin', username: 'admin', role: 'admin', password: '123' },
        { id: 'waiter1', username: 'pramusaji1', role: 'waitstaff', password: '123' },
        { id: 'cashier1', username: 'kasir1', role: 'cashier', password: '123' },
        { id: 'sk-kitchen', username: 'skkitchen', role: 'stock-keeper-kitchen', password: '123' },
        { id: 'sk-floor', username: 'skfloor', role: 'stock-keeper-floor', password: '123' },
        { id: 'sk-facility', username: 'skfacility', role: 'stock-keeper-facility', password: '123' },
        { id: 'sk-factory', username: 'skfactory', role: 'stock-keeper-factory', password: '123' },
        { id: 'qc-kitchen', username: 'qckitchen', role: 'quality-control-kitchen', password: '123' },
    ];
  }
}

class DataManager {
    private static instance: DataManager;
    public menuItems: MenuItem[];
    public inventoryItems: InventoryItem[];
    public orders: Order[];
    public tables: { id: string; name: string }[];
    public inventoryLogs: InventoryLog[];
    public dailyReports: DailyReportData[];
    public purchaseRequests: PurchaseRequest[];
    public userManager: UserManager;
    public orderCounter: number;

    private constructor() {
        this.userManager = new UserManager();

        this.menuItems = JSON.parse(JSON.stringify(initialMenuItems), (key, value) => {
            if (key === 'startDate' || key === 'endDate' || key === 'createdAt' || key === 'reservationDateTime') {
                return new Date(value);
            }
            return value;
        });

        this.inventoryItems = [
            // Kitchen
            { id: 'flour', name: 'Flour', category: 'Kitchen', stock: 50, unit: 'kg' },
            { id: 'tomato', name: 'Tomatoes', category: 'Kitchen', stock: 20, unit: 'kg' },
            { id: 'cheese', name: 'Cheese', category: 'Kitchen', stock: 15, unit: 'kg' },
            // Floor
            { id: 'napkins', name: 'Napkins', category: 'Floor', stock: 500, unit: 'pcs' },
            { id: 'straws', name: 'Straws', category: 'Floor', stock: 1000, unit: 'pcs' },
            // Facilities
            { id: 'soap', name: 'Hand Soap', category: 'Facilities', stock: 10, unit: 'bottles' },
            { id: 'lightbulb', name: 'Light Bulb', category: 'Facilities', stock: 25, unit: 'pcs' },
            // Factory
            { id: 'pizza-dough', name: 'Pizza Dough', category: 'Factory', stock: 100, unit: 'portions' },
        ];
        
        this.orders = JSON.parse(JSON.stringify(initialOrders), (key, value) => {
            if (key === 'createdAt' || key === 'reservationDateTime') {
                return new Date(value);
            }
            return value;
        });

        this.tables = [
          { id: "1", name: "Table 1" },
          { id: "2", name: "Table 2" },
          { id: "3", name: "Table 3" },
          { id: "4", name: "Table 4" },
          { id: "5", name: "Table 5" },
          { id: "6", name: "Table 6" },
          { id: "7", name: "Table 7" },
          { id: "8", name: "Table 8" },
          { id: "9", name: "Table 9" },
          { id: "10", name: "Table 10" },
          { id: "12", name: "VIP Room" },
        ];
        
        this.inventoryLogs = [];
        this.dailyReports = [];
        this.purchaseRequests = [];
        this.orderCounter = this.orders.length + 1; // Initialize based on existing orders
    }

    public static getInstance(): DataManager {
        if (!DataManager.instance) {
            DataManager.instance = new DataManager();
        }
        return DataManager.instance;
    }
    
    public addDailyReport(report: DailyReportData) {
        this.dailyReports.push(report);
    }
    
    public addPurchaseRequest(request: PurchaseRequest) {
        this.purchaseRequests.push(request);
    }
    
    public resetDailyData() {
        // Reset orders to a clean state, removing all transactions
        this.orders = [];
        this.orderCounter = 1; // Reset order counter
        this.menuItems = JSON.parse(JSON.stringify(initialMenuItems), (key, value) => {
             if (key === 'startDate' || key === 'endDate' || key === 'createdAt' || key === 'reservationDateTime') {
                return new Date(value);
            }
            return value;
        });
        // You could also reset inventory logs if needed
        // this.inventoryLogs = [];
    }
}

export const dataManager = DataManager.getInstance();

export const customerData = [
  { month: "January", new: 45, repeat: 25 },
  { month: "February", new: 55, repeat: 35 },
  { month: "March", new: 60, repeat: 48 },
  { month: "April", new: 50, repeat: 55 },
  { month: "May", new: 70, repeat: 60 },
  { month: "June", new: 65, repeat: 68 },
];

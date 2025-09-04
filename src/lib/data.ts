

import type { User } from './auth';

export type MenuItemAvailability = "available" | "sold-out";
export type MenuItemType = "standard" | "steak";
export type SteakVariant = "alacarte" | "mukbang";
export type SteakPricingMethod = "per_item" | "per_kg";
export type CookingLevel = "rare" | "medium-rare" | "medium" | "medium-well" | "well-done";

export interface AvailableSteak {
  id: string; // e.g., 'toma-1'
  weightKg: number;
}

export interface BaseMenuItem {
  id: string;
  name: string;
  category: string;
  availability: MenuItemAvailability;
  itemType: MenuItemType;
}

export interface StandardMenuItem extends BaseMenuItem {
  itemType: "standard";
  price: number;
  discount?: {
    percentage: number;
    startDate?: Date;
    endDate?: Date;
  };
}

export interface SteakMenuItem extends BaseMenuItem {
  itemType: "steak";
  variant: SteakVariant;
  pricingMethod: SteakPricingMethod;
  pricePerKg?: number;
  price?: number;
  sideDishCount: number;
  availableStock?: AvailableSteak[];
  discount?: {
    percentage: number;
    startDate?: Date;
    endDate?: Date;
  };
}

export type MenuItem = StandardMenuItem | SteakMenuItem;

export type SideDish = {
    id: string;
    name: string;
};

export type OrderItemStatus = 'pending' | 'completed';

export type OrderItem = {
  id: string; // Unique ID for each item in the order
  menuItemId: string;
  quantity: number;
  completedQuantity: number;
  completedQuantities: number[];
  price: number; // Price after discount and/or weight calculation
  originalPrice: number; // Original price before any modifications
  discountAmount: number; // Total discount for this line item
  status: OrderItemStatus;
  notes?: string;
  cookingLevel?: CookingLevel;
  sideDishes?: string[];
  weightKg?: number;
  steakStockId?: string; // e.g. 'toma-1'
};

export type TableType = "standard" | "extra";

export type TableData = {
  id: string;
  name: string;
  type: TableType;
}

export type PaymentMethod = 'credit-card' | 'debit-card' | 'qris' | 'cash' | 'bank-transfer';

export type KitchenStatus = 'pending' | 'in-progress' | 'ready';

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
  kitchenStatus: KitchenStatus;
  subtotal: number;
  tax: number;
  total: number;
  totalDiscount: number;
  createdBy: string; // username of waitstaff
  createdAt: Date;
  updatedAt: Date;
  paymentMethod?: PaymentMethod;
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
    totalNewCustomers: number;
    totalRepeatCustomers: number;
    averageOrderValue: number;
    closedOrders: Order[];
}

export type AppSettings = {
    disableForcePrint: boolean;
};

const initialMenuItems: MenuItem[] = [
    // Spaghetti
    { id: "spaghetti-cb", name: "Spaghetti Carbonara Brisket", price: 115000, category: "Main Course", availability: "available", itemType: "standard" },
    { id: "spaghetti-cc", name: "Spaghetti Carbonara Chicken", price: 95000, category: "Main Course", availability: "available", itemType: "standard" },
    { id: "spaghetti-ps", name: "Spaghetti Pesto Sei", price: 110000, category: "Main Course", availability: "available", itemType: "standard" },
    { id: "spaghetti-pc", name: "Spaghetti Pesto Chicken", price: 90000, category: "Main Course", availability: "available", itemType: "standard" },

    // Salad
    { id: "salad-rc4", name: "Salad Roll Chicken (4pcs)", price: 55000, category: "Salad", availability: "available", itemType: "standard" },
    { id: "salad-rc8", name: "Salad Roll Chicken (8pcs)", price: 85000, category: "Salad", availability: "available", itemType: "standard" },
    { id: "salad-rsb", name: "Salad Roll Smoke Brisket", price: 95000, category: "Salad", availability: "available", itemType: "standard" },
    { id: "salad-ma", name: "Salad Mix Avocado", price: 60000, category: "Salad", availability: "available", itemType: "standard" },
    { id: "salad-mc", name: "Salad Mix Chicken", price: 75000, category: "Salad", availability: "available", itemType: "standard" },
    { id: "salad-mb", name: "Salad Mix Brisket", price: 85000, category: "Salad", availability: "available", itemType: "standard" },

    // Other existing items
    { id: "1", name: "Margherita Pizza", price: 125000, category: "Main Course", availability: "available", itemType: "standard" },
    { id: "4", name: "Tiramisu", price: 65000, category: "Dessert", availability: "available", itemType: "standard" },
    { 
        id: "6", 
        name: "Garlic Bread", 
        price: 40000, 
        category: "Appetizer", 
        availability: "available", 
        itemType: "standard", 
        discount: {
            percentage: 10,
            startDate: new Date(new Date().setDate(new Date().getDate() - 2)),
            endDate: new Date(new Date().setDate(new Date().getDate() + 5)),
        }
    },
    // Steak Premium
    {
        id: 'steak-toma',
        name: 'Tomahawk',
        category: 'Steak Premium',
        availability: 'available',
        itemType: 'steak',
        variant: 'alacarte',
        pricingMethod: 'per_kg',
        pricePerKg: 350000,
        sideDishCount: 3,
        availableStock: [
            { id: 'toma-1', weightKg: 1.2 },
            { id: 'toma-2', weightKg: 1.3 },
        ]
    },
    {
        id: 'steak-opribs',
        name: 'OP Ribs',
        category: 'Steak Premium',
        availability: 'available',
        itemType: 'steak',
        variant: 'alacarte',
        pricingMethod: 'per_kg',
        pricePerKg: 320000,
        sideDishCount: 3,
        availableStock: [
            { id: 'op-1', weightKg: 1.0 },
            { id: 'op-2', weightKg: 1.1 },
        ]
    },
    {
        id: 'steak-picanha',
        name: 'Picanha',
        category: 'Steak Premium',
        availability: 'available',
        itemType: 'steak',
        variant: 'alacarte',
        pricingMethod: 'per_kg',
        pricePerKg: 280000,
        sideDishCount: 2,
        availableStock: [
            { id: 'pica-1', weightKg: 0.8 },
            { id: 'pica-2', weightKg: 0.85 },
            { id: 'pica-3', weightKg: 0.9 },
        ]
    },

    // Raw Juice
    { id: "juice-ko", name: "Kale Original", price: 45000, category: "Raw Juice", availability: "available", itemType: "standard" },
    { id: "juice-km", name: "Kale Manggo", price: 50000, category: "Raw Juice", availability: "available", itemType: "standard" },
    { id: "juice-kg", name: "Kale Guava", price: 50000, category: "Raw Juice", availability: "available", itemType: "standard" },
    { id: "juice-kml", name: "Kale Melon", price: 50000, category: "Raw Juice", availability: "available", itemType: "standard" },
    { id: "juice-kc", name: "Kale Carrot", price: 50000, category: "Raw Juice", availability: "available", itemType: "standard" },
    { id: "juice-kb", name: "Kale Beet", price: 50000, category: "Raw Juice", availability: "available", itemType: "standard" },
    { id: "juice-tu", name: "Tumericano", price: 40000, category: "Raw Juice", availability: "available", itemType: "standard" },
    { id: "juice-ro", name: "Romaine Orange", price: 45000, category: "Raw Juice", availability: "available", itemType: "standard" },

    // Beverage
    { id: "bev-it", name: "Iced Tea", price: 25000, category: "Beverage", availability: "available", itemType: "standard" },
    { id: "bev-ilt", name: "Ice Lemon Tea", price: 30000, category: "Beverage", availability: "available", itemType: "standard" },
    { id: "bev-ilyt", name: "Ice Lychee Tea", price: 35000, category: "Beverage", availability: "available", itemType: "standard" },
    { id: "bev-l", name: "Lemonade", price: 35000, category: "Beverage", availability: "available", itemType: "standard" },
    { id: "bev-iw", name: "Infuse Water", price: 20000, category: "Beverage", availability: "available", itemType: "standard" },

    // Milkshake
    { id: "milk-c", name: "Milkshake Coklat", price: 40000, category: "Milkshake", availability: "available", itemType: "standard" },
    { id: "milk-rv", name: "Milkshake Red Velvet", price: 40000, category: "Milkshake", availability: "available", itemType: "standard" },
    { id: "milk-t", name: "Milkshake Taro", price: 40000, category: "Milkshake", availability: "available", itemType: "standard" },
    { id: "milk-m", name: "Milkshake Matcha", price: 40000, category: "Milkshake", availability: "available", itemType: "standard" },
    { id: "milk-b", name: "Milkshake Banana", price: 40000, category: "Milkshake", availability: "available", itemType: "standard" },
];

const initialOrders: Order[] = [];
const initialSideDishes: SideDish[] = [
    { id: 'sd1', name: 'French Fries' },
    { id: 'sd2', name: 'Mashed Potato' },
    { id: 'sd3', name: 'Potato Wedges' },
    { id: 'sd4', name: 'Sautéed Vegetables' },
    { id: 'sd5', name: 'Corn on the Cob' },
    { id: 'sd6', name: 'Mac and Cheese' },
];


// In a real application, this data would be in a database.
// For this demo, we'll manage it in-memory.
class UserManager {
  public users: User[];

  constructor() {
    this.users = [
        { id: 'admin', username: 'admin', role: 'admin', password: '123' },
        { id: 'waiter1', username: 'pramusaji1', role: 'waitstaff', password: '123' },
        { id: 'waiter2', username: 'pramusaji2', role: 'waitstaff', password: '123' },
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
    public steakSideDishes: SideDish[];
    public inventoryItems: InventoryItem[];
    public orders: Order[];
    public historicalOrders: Order[]; // For long-term storage
    public salesTarget: number; // Monthly sales target
    public tables: TableData[];
    public inventoryLogs: InventoryLog[];
    public dailyReports: DailyReportData[];
    public purchaseRequests: PurchaseRequest[];
    public userManager: UserManager;
    public orderCounter: number;
    public appSettings: AppSettings;

    private constructor() {
        this.userManager = new UserManager();
        this.steakSideDishes = JSON.parse(JSON.stringify(initialSideDishes));
        this.salesTarget = 50000000; // Default sales target
        this.appSettings = { disableForcePrint: false };

        this.menuItems = JSON.parse(JSON.stringify(initialMenuItems), (key, value) => {
            if (key === 'startDate' || key === 'endDate' || key === 'createdAt' || key === 'updatedAt' || key === 'reservationDateTime') {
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
            if (key === 'createdAt' || key === 'updatedAt' || key === 'reservationDateTime') {
                return new Date(value);
            }
            return value;
        });

        this.historicalOrders = [];

        this.tables = [
            { id: "1", name: "Table 1", type: "standard" },
            { id: "2", name: "Table 2", type: "standard" },
            { id: "3", name: "Table 3", type: "standard" },
            { id: "4", name: "Table 4", type: "standard" },
            { id: "5", name: "Table 5", type: "standard" },
            { id: "6", name: "Table 6", type: "standard" },
            { id: "7", name: "Table 7", type: "standard" },
            { id: "8", name: "Table 8", type: "standard" },
            { id: "9", name: "Table 9", type: "standard" },
            { id: "10", name: "Table 10", type: "standard" },
            { id: "11", name: "Table 11", type: "standard" },
            { id: "12", name: "Table 12", type: "standard" },
            { id: "13", name: "Table 13", type: "standard" },
            { id: "14", name: "Table 14", type: "standard" },
            { id: "15", name: "Table 15", type: "standard" },
            { id: "16", name: "Table 16", type: "standard" },
            { id: "17", name: "Table 17", type: "standard" },
            { id: "18", name: "Table 18", type: "standard" },
            { id: "19", name: "Table 19", type: "standard" },
            { id: "20", name: "Table 20", type: "standard" },
            { id: "21", name: "Table 21", type: "standard" },
            { id: "22", name: "VIP Room", type: "standard" },
        ];
        
        this.inventoryLogs = [];
        this.dailyReports = [];
        this.purchaseRequests = [];
        this.orderCounter = this.orders.length + 1;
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
        // Archive closed orders to historical data
        this.historicalOrders.push(...this.orders.filter(o => o.status === 'closed'));
        
        // Reset only daily transactional data
        this.orders = [];
        this.orderCounter = 1;
        
        // Reset menu availability (especially for steaks)
        this.menuItems = JSON.parse(JSON.stringify(initialMenuItems), (key, value) => {
             if (key === 'startDate' || key === 'endDate' || key === 'createdAt' || key === 'updatedAt' || key === 'reservationDateTime') {
                return new Date(value);
            }
            return value;
        });
    }

    public setSalesTarget(newTarget: number) {
        this.salesTarget = newTarget;
    }

    public updateAppSettings(newSettings: AppSettings) {
        this.appSettings = newSettings;
    }
}

export const dataManager = DataManager.getInstance();

export const customerData = [
  { month: "January", new: 0, repeat: 0 },
  { month: "February", new: 0, repeat: 0 },
  { month: "March", new: 0, repeat: 0 },
  { month: "April", new: 0, repeat: 0 },
  { month: "May", new: 0, repeat: 0 },
  { month: "June", new: 0, repeat: 0 },
];

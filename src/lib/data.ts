export type MenuItem = {
  id: string;
  name: string;
  price: number;
  category: string;
  stock: number;
  discount?: {
    percentage: number;
    startDate: Date;
    endDate: Date;
  };
};

export type OrderItem = {
  menuItemId: string;
  quantity: number;
  price: number;
};

export type Order = {
  id: string;
  table: string;
  customer: {
    name: string;
    phone: string;
    type: "new" | "repeat";
    location: string;
  };
  items: OrderItem[];
  status: "open" | "closed";
  total: number;
  createdAt: Date;
};

export const menuItems: MenuItem[] = [
  { id: "1", name: "Margherita Pizza", price: 208000, category: "Main Course", stock: 20 },
  { id: "2", name: "Caesar Salad", price: 136000, category: "Appetizer", stock: 30 },
  { id: "3", name: "Spaghetti Carbonara", price: 240000, category: "Main Course", stock: 15 },
  { id: "4", name: "Tiramisu", price: 108000, category: "Dessert", stock: 25 },
  { id: "5", name: "Iced Tea", price: 40000, category: "Beverage", stock: 50 },
  { id: "6", name: "Garlic Bread", price: 80000, category: "Appetizer", stock: 40, discount: {
    percentage: 10,
    startDate: new Date(new Date().setDate(new Date().getDate() - 2)),
    endDate: new Date(new Date().setDate(new Date().getDate() + 5)),
  }},
];

export const inventoryItems = [
    { id: 'flour', name: 'Flour', stock: 50, unit: 'kg' },
    { id: 'tomato', name: 'Tomatoes', stock: 20, unit: 'kg' },
    { id: 'cheese', name: 'Cheese', stock: 15, unit: 'kg' },
    { id: 'lettuce', name: 'Lettuce', stock: 10, unit: 'heads' },
    { id: 'pasta', name: 'Pasta', stock: 40, unit: 'kg' },
];

export const orders: Order[] = [
  {
    id: "ORD001",
    table: "Table 5",
    customer: { name: "John Doe", phone: "555-1234", type: "repeat", location: "City Center" },
    items: [
      { menuItemId: "1", quantity: 1, price: 208000 },
      { menuItemId: "5", quantity: 2, price: 40000 },
    ],
    status: "open",
    total: 288000,
    createdAt: new Date(new Date().setHours(12, 30)),
  },
  {
    id: "ORD002",
    table: "Table 2",
    customer: { name: "Jane Smith", phone: "555-5678", type: "new", location: "Suburbs" },
    items: [{ menuItemId: "3", quantity: 2, price: 240000 }],
    status: "open",
    total: 480000,
    createdAt: new Date(new Date().setHours(13, 15)),
  },
  {
    id: "ORD003",
    table: "Takeaway",
    customer: { name: "Peter Jones", phone: "555-9999", type: "repeat", location: "Downtown" },
    items: [
        { menuItemId: '2', quantity: 1, price: 136000 },
        { menuItemId: '4', quantity: 1, price: 108000 },
    ],
    status: "closed",
    total: 244000,
    createdAt: new Date(new Date().setHours(11, 45)),
  }
];

export const customerData = [
  { month: "January", new: 45, repeat: 25 },
  { month: "February", new: 55, repeat: 35 },
  { month: "March", new: 60, repeat: 48 },
  { month: "April", new: 50, repeat: 55 },
  { month: "May", new: 70, repeat: 60 },
  { month: "June", new: 65, repeat: 68 },
];

export const tables = [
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
  { id: "11", name: "Table 11" },
  { id: "12", name: "Table 12" },
];

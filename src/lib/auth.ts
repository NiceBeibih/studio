
export type User = {
  id: string;
  username: string;
  role: 'admin' | 'waitstaff' | 'cashier';
  password?: string;
};

export const users: User[] = [
    { id: 'admin', username: 'admin', role: 'admin', password: 'ijoijoan213' },
    { id: 'waiter1', username: 'pramusaji1', role: 'waitstaff', password: 'password123' },
    { id: 'cashier1', username: 'kasir1', role: 'cashier', password: 'password123' },
];

export const authenticateUser = (role: 'admin' | 'waitstaff' | 'cashier', passwordAttempt: string): boolean => {
    const user = users.find(u => u.role === role);
    if (!user || !user.password) return false;
    // In a real app, passwords would be hashed. For this demo, we use plain text.
    return user.password === passwordAttempt;
};

'use server';

import { dataManager } from "./data";

export type Role =
  | 'admin'
  | 'waitstaff'
  | 'cashier'
  | 'stock-keeper-kitchen'
  | 'stock-keeper-floor'
  | 'stock-keeper-facility'
  | 'stock-keeper-factory'
  | 'quality-control-kitchen';

export type User = {
  id: string;
  username: string;
  role: Role;
  password?: string;
};

export const authenticateUser = async (usernameAttempt: string, passwordAttempt: string): Promise<User | null> => {
    const user = dataManager.userManager.users.find(u => u.username === usernameAttempt);
    if (!user || !user.password) return null;
    // In a real app, passwords would be hashed. For this demo, we use plain text.
    if(user.password === passwordAttempt) {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    }
    return null;
};

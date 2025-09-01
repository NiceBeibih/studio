
export type Role =
  | 'admin'
  | 'waitstaff'
  | 'cashier'
  | 'stock-keeper-kitchen'
  | 'stock-keeper-floor'
  | 'stock-keeper-facility'
  | 'stock-keeper-factory';

export type User = {
  id: string;
  username: string;
  role: Role;
  password?: string;
};

// In a real application, this data would be in a database.
// For this demo, we'll manage it in-memory.
class UserManager {
  private static instance: UserManager;
  public users: User[];

  private constructor() {
    this.users = [
        { id: 'admin', username: 'admin', role: 'admin', password: 'ijoijoan213' },
        { id: 'waiter1', username: 'pramusaji1', role: 'waitstaff', password: 'password123' },
        { id: 'cashier1', username: 'kasir1', role: 'cashier', password: 'password123' },
        { id: 'sk-kitchen', username: 'skkitchen', role: 'stock-keeper-kitchen', password: 'password123' },
        { id: 'sk-floor', username: 'skfloor', role: 'stock-keeper-floor', password: 'password123' },
        { id: 'sk-facility', username: 'skfacility', role: 'stock-keeper-facility', password: 'password123' },
        { id: 'sk-factory', username: 'skfactory', role: 'stock-keeper-factory', password: 'password123' },
    ];
  }

  public static getInstance(): UserManager {
    if (!UserManager.instance) {
      UserManager.instance = new UserManager();
    }
    return UserManager.instance;
  }
}

export const userManager = UserManager.getInstance();


export const authenticateUser = (usernameAttempt: string, passwordAttempt: string): User | null => {
    const user = userManager.users.find(u => u.username === usernameAttempt);
    if (!user || !user.password) return null;
    // In a real app, passwords would be hashed. For this demo, we use plain text.
    if(user.password === passwordAttempt) {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    }
    return null;
};

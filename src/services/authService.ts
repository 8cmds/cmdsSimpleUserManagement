import Database from 'better-sqlite3';
import bcrypt from 'bcrypt';
import { User } from '../types';

export class AuthService {
  constructor(private db: Database.Database) {}

  async validateCredentials(username: string, password: string): Promise<User> {
    if (!username?.trim() || !password?.trim()) {
      throw new Error('Username and password are required');
    }

    const user = this.db.prepare('SELECT * FROM users WHERE username = ?').get(username) as User | undefined;

    if (!user) throw new Error('Invalid credentials');

    const match = await bcrypt.compare(password, user.password);
    if (!match) throw new Error('Invalid credentials');

    if (!user.is_active) throw new Error('Account is inactive');

    return user;
  }
}

import Database from 'better-sqlite3';
import bcrypt from 'bcrypt';
import { User, CreateUserInput, UpdateUserInput } from '../types';

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9_]{3,30}$/.test(username);
}

function isValidName(name: string): boolean {
  return name.length <= 50 && /^[\p{L}\s'\-]+$/u.test(name);
}

export class UserService {
  constructor(private db: Database.Database) {}

  createUser(input: CreateUserInput): User {
    const username = input.username?.trim() ?? '';
    const password = input.password ?? '';

    if (!username) throw new Error('Username is required');
    if (!isValidUsername(username)) throw new Error('Username must be 3–30 characters: letters, digits and underscore only');
    if (!password) throw new Error('Password is required');
    if (password.length < 6) throw new Error('Password must be at least 6 characters');

    const email      = input.email?.trim() || null;
    const first_name = input.first_name?.trim() || null;
    const last_name  = input.last_name?.trim() || null;

    if (email && !isValidEmail(email)) throw new Error('Invalid email format');
    if (first_name && !isValidName(first_name)) throw new Error('First name contains invalid characters');
    if (last_name  && !isValidName(last_name))  throw new Error('Last name contains invalid characters');

    const existing = this.db.prepare('SELECT id FROM users WHERE lower(username) = lower(?)').get(username);
    if (existing) throw new Error('Username is already taken');

    if (email) {
      const emailExists = this.db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email);
      if (emailExists) throw new Error('Email address is already in use');
    }

    const hash = bcrypt.hashSync(password, 10);
    const now  = new Date().toISOString();

    const result = this.db.prepare(`
      INSERT INTO users (username, password, email, first_name, last_name, is_admin, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(username, hash, email, first_name, last_name, input.is_admin ?? 0, input.is_active ?? 1, now, now);

    return this.getUserById(result.lastInsertRowid as number)!;
  }

  getUserById(id: number): User | undefined {
    return this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | undefined;
  }

  getUserByUsername(username: string): User | undefined {
    return this.db.prepare('SELECT * FROM users WHERE lower(username) = lower(?)').get(username.trim()) as User | undefined;
  }

  getAllUsers(): User[] {
    return this.db.prepare('SELECT * FROM users ORDER BY created_at DESC').all() as User[];
  }

  searchUsers(query: string): User[] {
    const pattern = `%${query.trim()}%`;
    return this.db.prepare(`
      SELECT * FROM users
      WHERE username    LIKE ? COLLATE NOCASE
         OR email       LIKE ? COLLATE NOCASE
         OR first_name  LIKE ? COLLATE NOCASE
         OR last_name   LIKE ? COLLATE NOCASE
      ORDER BY created_at DESC
    `).all(pattern, pattern, pattern, pattern) as User[];
  }

  updateUser(id: number, input: UpdateUserInput): User {
    const user = this.getUserById(id);
    if (!user) throw new Error('User not found');

    const username   = input.username   !== undefined ? input.username.trim()   : undefined;
    const email      = input.email      !== undefined ? (input.email.trim() || null) : undefined;
    const first_name = input.first_name !== undefined ? (input.first_name.trim() || null) : undefined;
    const last_name  = input.last_name  !== undefined ? (input.last_name.trim() || null) : undefined;

    if (username !== undefined) {
      if (!username) throw new Error('Username is required');
      if (!isValidUsername(username)) throw new Error('Username must be 3–30 characters: letters, digits and underscore only');
      if (username.toLowerCase() !== user.username.toLowerCase()) {
        const dup = this.db.prepare('SELECT id FROM users WHERE lower(username) = lower(?) AND id != ?').get(username, id);
        if (dup) throw new Error('Username is already taken');
      }
    }
    if (email !== null && email !== undefined && !isValidEmail(email)) throw new Error('Invalid email format');
    if (email && email.toLowerCase() !== (user.email ?? '').toLowerCase()) {
      const dup = this.db.prepare('SELECT id FROM users WHERE lower(email) = lower(?) AND id != ?').get(email, id);
      if (dup) throw new Error('Email address is already in use');
    }
    if (first_name && !isValidName(first_name)) throw new Error('First name contains invalid characters');
    if (last_name  && !isValidName(last_name))  throw new Error('Last name contains invalid characters');

    let hashedPassword: string | undefined;
    if (input.password !== undefined && input.password !== '') {
      if (input.password.length < 6) throw new Error('Password must be at least 6 characters');
      hashedPassword = bcrypt.hashSync(input.password, 10);
    }

    const updates: string[] = [];
    const values:  unknown[] = [];

    if (username   !== undefined)      { updates.push('username = ?');   values.push(username); }
    if (hashedPassword !== undefined)  { updates.push('password = ?');   values.push(hashedPassword); }
    if (email      !== undefined)      { updates.push('email = ?');      values.push(email); }
    if (first_name !== undefined)      { updates.push('first_name = ?'); values.push(first_name); }
    if (last_name  !== undefined)      { updates.push('last_name = ?');  values.push(last_name); }
    if (input.is_admin  !== undefined) { updates.push('is_admin = ?');   values.push(input.is_admin); }
    if (input.is_active !== undefined) { updates.push('is_active = ?');  values.push(input.is_active); }

    if (updates.length === 0) return user;

    updates.push('updated_at = ?');
    values.push(new Date().toISOString());
    values.push(id);

    this.db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    return this.getUserById(id)!;
  }

  deleteUser(id: number): void {
    const user = this.getUserById(id);
    if (!user) throw new Error('User not found');
    this.db.prepare('DELETE FROM users WHERE id = ?').run(id);
  }

  toggleActive(id: number): User {
    const user = this.getUserById(id);
    if (!user) throw new Error('User not found');
    const newStatus = user.is_active === 1 ? 0 : 1;
    this.db.prepare('UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?')
      .run(newStatus, new Date().toISOString(), id);
    return this.getUserById(id)!;
  }
}

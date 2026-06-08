import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { runMigrations } from '../../src/database/migrations';
import { UserService } from '../../src/services/userService';

function createTestDb() {
  const db = new Database(':memory:');
  runMigrations(db);
  return db;
}

describe('UserService', () => {
  let db: Database.Database;
  let service: UserService;

  beforeEach(() => {
    db = createTestDb();
    service = new UserService(db);
  });

  afterEach(() => {
    db.close();
  });

  // ── createUser ─────────────────────────────────────────────────────────────
  describe('createUser', () => {
    it('creates a user with hashed password', () => {
      const user = service.createUser({ username: 'alice', password: 'pass123' });
      expect(user.id).toBeDefined();
      expect(user.username).toBe('alice');
      expect(user.password).not.toBe('pass123');
      expect(user.is_active).toBe(1);
      expect(user.is_admin).toBe(0);
    });

    it('creates a user with all fields', () => {
      const user = service.createUser({
        username: 'bob', password: 'pass123', email: 'bob@test.com',
        first_name: 'Bob', last_name: 'Smith', is_admin: 1,
      });
      expect(user.email).toBe('bob@test.com');
      expect(user.first_name).toBe('Bob');
      expect(user.last_name).toBe('Smith');
      expect(user.is_admin).toBe(1);
    });

    it('throws when username is missing', () => {
      expect(() => service.createUser({ username: '', password: 'pass123' }))
        .toThrow('required');
    });

    it('throws when username is invalid format', () => {
      expect(() => service.createUser({ username: 'ab', password: 'pass123' }))
        .toThrow('3');
    });

    it('throws when password is missing', () => {
      expect(() => service.createUser({ username: 'alice', password: '' }))
        .toThrow('required');
    });

    it('throws when password is too short', () => {
      expect(() => service.createUser({ username: 'alice', password: 'abc' }))
        .toThrow('6 characters');
    });

    it('throws on duplicate username', () => {
      service.createUser({ username: 'alice', password: 'pass123' });
      expect(() => service.createUser({ username: 'alice', password: 'pass456' }))
        .toThrow('taken');
    });

    it('throws on duplicate email', () => {
      service.createUser({ username: 'alice', password: 'pass123', email: 'a@b.com' });
      expect(() => service.createUser({ username: 'bob_xy', password: 'pass456', email: 'a@b.com' }))
        .toThrow('already in use');
    });

    it('throws on invalid email format', () => {
      expect(() => service.createUser({ username: 'alice', password: 'pass123', email: 'not-an-email' }))
        .toThrow('email');
    });

    it('trims whitespace from username', () => {
      const user = service.createUser({ username: '  alice  ', password: 'pass123' });
      expect(user.username).toBe('alice');
    });
  });

  // ── getUserById ────────────────────────────────────────────────────────────
  describe('getUserById', () => {
    it('returns existing user', () => {
      const created = service.createUser({ username: 'alice', password: 'pass123' });
      const found = service.getUserById(created.id);
      expect(found?.username).toBe('alice');
    });

    it('returns undefined for non-existent id', () => {
      expect(service.getUserById(9999)).toBeUndefined();
    });
  });

  // ── updateUser ─────────────────────────────────────────────────────────────
  describe('updateUser', () => {
    it('updates user fields', () => {
      const user = service.createUser({ username: 'alice', password: 'pass123' });
      const updated = service.updateUser(user.id, { first_name: 'Alice', last_name: 'Wonder' });
      expect(updated.first_name).toBe('Alice');
      expect(updated.last_name).toBe('Wonder');
    });

    it('updates password with hashing', () => {
      const user = service.createUser({ username: 'alice', password: 'pass123' });
      const updated = service.updateUser(user.id, { password: 'newpass123' });
      expect(updated.password).not.toBe('newpass123');
      expect(updated.password).not.toBe(user.password);
    });

    it('throws when user not found', () => {
      expect(() => service.updateUser(9999, { first_name: 'X' })).toThrow('not found');
    });

    it('throws on duplicate username during update', () => {
      service.createUser({ username: 'alice', password: 'pass123' });
      const bob = service.createUser({ username: 'bob_xy', password: 'pass456' });
      expect(() => service.updateUser(bob.id, { username: 'alice' })).toThrow('taken');
    });

    it('throws when new password is too short', () => {
      const user = service.createUser({ username: 'alice', password: 'pass123' });
      expect(() => service.updateUser(user.id, { password: 'abc' })).toThrow('6 characters');
    });

    it('returns unchanged user when no fields provided', () => {
      const user = service.createUser({ username: 'alice', password: 'pass123' });
      const updated = service.updateUser(user.id, {});
      expect(updated.username).toBe('alice');
    });
  });

  // ── deleteUser ─────────────────────────────────────────────────────────────
  describe('deleteUser', () => {
    it('deletes an existing user', () => {
      const user = service.createUser({ username: 'alice', password: 'pass123' });
      service.deleteUser(user.id);
      expect(service.getUserById(user.id)).toBeUndefined();
    });

    it('throws when user not found', () => {
      expect(() => service.deleteUser(9999)).toThrow('not found');
    });
  });

  // ── searchUsers ────────────────────────────────────────────────────────────
  describe('searchUsers', () => {
    beforeEach(() => {
      service.createUser({ username: 'alice_x', password: 'pass123', email: 'alice@test.com', first_name: 'Alice', last_name: 'Wonder' });
      service.createUser({ username: 'bob_xy',  password: 'pass456', email: 'bob@test.com',   first_name: 'Bob',   last_name: 'Smith'  });
    });

    it('finds user by username', () => {
      const results = service.searchUsers('alice');
      expect(results).toHaveLength(1);
      expect(results[0].username).toBe('alice_x');
    });

    it('finds user by email', () => {
      const results = service.searchUsers('bob@test');
      expect(results).toHaveLength(1);
      expect(results[0].username).toBe('bob_xy');
    });

    it('finds user by first_name', () => {
      expect(service.searchUsers('Alice')).toHaveLength(1);
    });

    it('finds user by last_name', () => {
      expect(service.searchUsers('Smith')).toHaveLength(1);
    });

    it('returns empty array when no match', () => {
      expect(service.searchUsers('xyz_no_match_here')).toHaveLength(0);
    });
  });

  // ── toggleActive ───────────────────────────────────────────────────────────
  describe('toggleActive', () => {
    it('deactivates an active user', () => {
      const user = service.createUser({ username: 'alice', password: 'pass123' });
      const updated = service.toggleActive(user.id);
      expect(updated.is_active).toBe(0);
    });

    it('activates an inactive user', () => {
      const user = service.createUser({ username: 'alice', password: 'pass123', is_active: 0 });
      const updated = service.toggleActive(user.id);
      expect(updated.is_active).toBe(1);
    });

    it('throws when user not found', () => {
      expect(() => service.toggleActive(9999)).toThrow('not found');
    });
  });
});

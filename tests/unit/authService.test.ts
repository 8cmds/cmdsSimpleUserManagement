import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { runMigrations } from '../../src/database/migrations';
import { UserService } from '../../src/services/userService';
import { AuthService } from '../../src/services/authService';

function createTestDb() {
  const db = new Database(':memory:');
  runMigrations(db);
  return db;
}

describe('AuthService', () => {
  let db: Database.Database;
  let userService: UserService;
  let authService: AuthService;

  beforeEach(() => {
    db = createTestDb();
    userService = new UserService(db);
    authService = new AuthService(db);
    userService.createUser({ username: 'alice_xy', password: 'correct_password', is_active: 1 });
    userService.createUser({ username: 'inactive', password: 'correct_password', is_active: 0 });
  });

  afterEach(() => db.close());

  describe('validateCredentials', () => {
    it('returns user on correct credentials', async () => {
      const user = await authService.validateCredentials('alice_xy', 'correct_password');
      expect(user.username).toBe('alice_xy');
      expect(user.id).toBeDefined();
    });

    it('throws on wrong password', async () => {
      await expect(authService.validateCredentials('alice_xy', 'wrong_password'))
        .rejects.toThrow('credentials');
    });

    it('throws for non-existent user', async () => {
      await expect(authService.validateCredentials('nobody_xyz', 'anypassword'))
        .rejects.toThrow('credentials');
    });

    it('throws for inactive user with correct message', async () => {
      await expect(authService.validateCredentials('inactive', 'correct_password'))
        .rejects.toThrow('inactive');
    });

    it('throws when username is empty', async () => {
      await expect(authService.validateCredentials('', 'correct_password'))
        .rejects.toThrow('required');
    });

    it('throws when password is empty', async () => {
      await expect(authService.validateCredentials('alice_xy', ''))
        .rejects.toThrow('required');
    });
  });
});

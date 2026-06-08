import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { makeCtx, makeAdminAgent, Ctx } from './support/setup';
import request from 'supertest';

describe('Boundary Values', () => {
  let ctx: Ctx;
  let admin: request.SuperAgentTest;

  beforeEach(async () => {
    ctx   = makeCtx();
    admin = await makeAdminAgent(ctx);
  });
  afterEach(() => ctx.db.close());

  // ── Username length ──────────────────────────────────────────────────────

  describe('Username length', () => {
    it('rejects 2-char username (below minimum)', async () => {
      expect((await admin.post('/users').send({ username: 'ab', password: 'Pass123!' })).status).toBe(400);
    });

    it('accepts 3-char username (minimum valid)', async () => {
      expect((await admin.post('/users').send({ username: 'abc', password: 'Pass123!' })).status).toBe(201);
    });

    it('accepts 30-char username (maximum valid)', async () => {
      expect((await admin.post('/users').send({ username: 'a'.repeat(30), password: 'Pass123!' })).status).toBe(201);
    });

    it('rejects 31-char username (above maximum)', async () => {
      expect((await admin.post('/users').send({ username: 'a'.repeat(31), password: 'Pass123!' })).status).toBe(400);
    });
  });

  // ── Password length ──────────────────────────────────────────────────────

  describe('Password length', () => {
    it('rejects 5-char password (below minimum)', async () => {
      expect((await admin.post('/users').send({ username: 'pw_bnd_5', password: 'abcde' })).status).toBe(400);
    });

    it('accepts 6-char password (minimum valid)', async () => {
      expect((await admin.post('/users').send({ username: 'pw_bnd_6', password: 'abcdef' })).status).toBe(201);
    });

    it('accepts 72-char password (bcrypt limit)', async () => {
      expect((await admin.post('/users').send({ username: 'pw_bnd_72', password: 'A'.repeat(72) })).status).toBe(201);
    });
  });

  // ── Name field length ────────────────────────────────────────────────────

  describe('Name field length', () => {
    it('accepts first_name of exactly 50 chars', async () => {
      const res = await admin.post('/users').send({ username: 'name50', password: 'Pass123!', first_name: 'A'.repeat(50) });
      expect(res.status).toBe(201);
    });

    it('rejects first_name of 51 chars', async () => {
      const res = await admin.post('/users').send({ username: 'name51', password: 'Pass123!', first_name: 'A'.repeat(51) });
      expect(res.status).toBe(400);
    });

    it('accepts last_name of exactly 50 chars', async () => {
      const res = await admin.post('/users').send({ username: 'lname50', password: 'Pass123!', last_name: 'A'.repeat(50) });
      expect(res.status).toBe(201);
    });
  });

  // ── Name field character set ─────────────────────────────────────────────

  describe('Name field character set', () => {
    const cases: Array<[string, string, number]> = [
      ['Jean-Claude', 'hyphen is valid',       201],
      ["O'Brien",     'apostrophe is valid',   201],
      ['Mary Jane',   'space is valid',        201],
      ['John123',     'digits not allowed',    400],
      ['<b>Bold</b>', 'HTML tags not allowed', 400],
      ['Alice_Smith', 'underscore not allowed',400],
    ];

    cases.forEach(([name, note, status], i) => {
      it(`${note}: "${name}"`, async () => {
        const res = await admin.post('/users').send({
          username: `nc_${i}_${Date.now()}`,
          password: 'Pass123!',
          first_name: name,
        });
        expect(res.status).toBe(status);
      });
    });
  });

  // ── Email format ─────────────────────────────────────────────────────────

  describe('Email format', () => {
    const cases: Array<[string, string, number]> = [
      ['a@b.c',        'minimal valid email',   201],
      ['nodomain.com', 'missing @',             400],
      ['@domain.com',  'missing local part',    400],
      ['user@domain',  'missing dot in domain', 400],
      ['user @b.c',    'space inside email',    400],
    ];

    cases.forEach(([email, note, status], i) => {
      it(`${note}: "${email}"`, async () => {
        const res = await admin.post('/users').send({
          username: `em_bnd_${i}_${Date.now()}`,
          password: 'Pass123!',
          email,
        });
        expect(res.status).toBe(status);
      });
    });
  });

  // ── ID boundaries ────────────────────────────────────────────────────────

  describe('ID boundaries for GET /users/:id', () => {
    it('returns 404 for id 0 (never exists)', async () => {
      expect((await admin.get('/users/0')).status).toBe(404);
    });

    it('returns 404 for negative id', async () => {
      expect((await admin.get('/users/-1')).status).toBe(404);
    });

    it('returns 404 for INT_MAX id', async () => {
      expect((await admin.get('/users/2147483647')).status).toBe(404);
    });
  });

  // ── Request body edge cases ──────────────────────────────────────────────

  describe('Request body edge cases', () => {
    it('rejects null username', async () => {
      const res = await admin.post('/users').send({ username: null, password: 'Pass123!' });
      expect(res.status).toBe(400);
    });

    it('handles numeric username safely (200 or 400)', async () => {
      const res = await admin.post('/users').send({ username: 12345, password: 'Pass123!' });
      expect([201, 400]).toContain(res.status);
    });
  });
});

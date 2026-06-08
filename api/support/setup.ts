import Database from 'better-sqlite3';
import request from 'supertest';
import express from 'express';
import { UserService } from '../../src/services/userService';
import { runMigrations } from '../../src/database/migrations';
import { buildApp } from './app-factory';

export interface Ctx {
  db: Database.Database;
  app: express.Express;
  svc: UserService;
  adminId: number;
  regularId: number;
}

export function makeCtx(): Ctx {
  const db = new Database(':memory:');
  runMigrations(db);
  const svc    = new UserService(db);
  const admin   = svc.createUser({ username: 'admin_usr',   password: 'Admin123!', is_admin: 1, is_active: 1 });
  const regular = svc.createUser({ username: 'regular_usr', password: 'Pass123!',  is_admin: 0, is_active: 1 });
  const app = buildApp(db);
  return { db, app, svc, adminId: admin.id, regularId: regular.id };
}

export async function makeAdminAgent(ctx: Ctx): Promise<request.SuperAgentTest> {
  const agent = request.agent(ctx.app);
  await agent.post('/login').type('form').send('username=admin_usr&password=Admin123!');
  return agent;
}

export async function makeRegularAgent(ctx: Ctx): Promise<request.SuperAgentTest> {
  const agent = request.agent(ctx.app);
  await agent.post('/login').type('form').send('username=regular_usr&password=Pass123!');
  return agent;
}

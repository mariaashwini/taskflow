/**
 * End-to-end tests: the real AppModule and setupApp() (exactly as main.ts
 * starts the app), called over HTTP with Supertest. Uses taskflow_test.
 */
import { Controller, Get, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  ERROR_CODES,
  type ErrorResponse,
  type HealthResponse,
} from '@taskflow/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';

const SECRET_DETAIL = 'internal detail that must never reach the client';

/** Exists only in this test, to reach the 500 path: no real route can fail yet. */
@Controller('test-only')
class ThrowingController {
  @Get('boom')
  boom(): never {
    throw new Error(SECRET_DETAIL);
  }
}

describe('API (e2e)', () => {
  // Typed with supertest's App, so getHttpServer() is not `any`.
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ThrowingController],
    }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  describe('GET /api/health', () => {
    it('answers 200 with the database up', async () => {
      const res = await request(app.getHttpServer()).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.body as HealthResponse).toEqual({
        status: 'ok',
        database: 'up',
      });
    });

    it('sends the security headers and no X-Powered-By', async () => {
      const res = await request(app.getHttpServer()).get('/api/health');

      expect(res.get('Cache-Control')).toBe('no-store');
      expect(res.get('X-Frame-Options')).toBe('DENY');
      expect(res.get('X-Content-Type-Options')).toBe('nosniff');
      expect(res.get('Content-Security-Policy')).toContain(
        "frame-ancestors 'none'",
      );
      expect(res.get('X-Powered-By')).toBeUndefined();
    });
  });

  describe('unknown routes', () => {
    it.each(['/api/does-not-exist', '/does-not-exist'])(
      '%s answers the standard 404',
      async (path) => {
        const res = await request(app.getHttpServer()).get(path);
        const body = res.body as ErrorResponse;

        expect(res.status).toBe(404);
        expect(body.error.code).toBe(ERROR_CODES.NOT_FOUND);
        expect(body.error.requestId).toEqual(expect.any(String));
        expect(res.text).not.toContain('does-not-exist');
        expect(res.text).not.toContain('stack');
      },
    );
  });

  describe('unexpected errors', () => {
    it('answers 500 INTERNAL_ERROR without internal details', async () => {
      const res = await request(app.getHttpServer()).get('/api/test-only/boom');
      const body = res.body as ErrorResponse;

      expect(res.status).toBe(500);
      expect(body.error.code).toBe(ERROR_CODES.INTERNAL_ERROR);
      expect(body.error.requestId).toEqual(expect.any(String));
      expect(res.text).not.toContain(SECRET_DETAIL);
      expect(res.text).not.toContain('stack');
    });
  });
});

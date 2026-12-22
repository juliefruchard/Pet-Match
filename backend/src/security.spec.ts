import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseService } from './database.service.js';
import { appOptions, configureSecurity, optionalPastDate } from './security.js';

type Row = Record<string, unknown>;

describe('Sécurité de l’API', () => {
  let app: NestExpressApplication;
  let sessionUser: Row | null;
  let queries: string[];

  beforeEach(async () => {
    sessionUser = null;
    queries = [];
    // Base simulée : seule la session renvoie une ligne.
    const query = async (sql: string) => {
      queries.push(sql);
      const rows = sql.includes('FROM sessions') && sessionUser ? [sessionUser] : [];
      return { rows, rowCount: rows.length };
    };
    const module = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService, { provide: DatabaseService, useValue: { pool: { query } } }],
    }).compile();
    app = module.createNestApplication<NestExpressApplication>(appOptions);
    configureSecurity(app);
    await app.init();
  });

  afterEach(() => app.close());

  const cookie = 'petmatch_session=token';

  it('refuse une écriture venant d’un autre site', () =>
    request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Origin', 'https://malveillant.example')
      .expect(403));

  it('accepte une écriture venant du frontend', () =>
    request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Origin', 'http://localhost:3000')
      .expect(201));

  it('n’interprète pas les formulaires HTML', () =>
    request(app.getHttpServer())
      .post('/api/auth/register')
      .type('form')
      .send({ name: 'Camille', email: 'camille@example.fr', password: 'motdepasse' })
      .expect(400));

  it('ne divulgue pas le compte existant à l’inscription', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: 'Camille', email: 'camille@example.fr', password: 'motdepasse' })
      .expect(409);
    expect(response.body.user).toBeUndefined();
  });

  it('exige une session pour lire les candidatures', () =>
    request(app.getHttpServer()).get('/api/applications').expect(401));

  it('ne renvoie pas le dossier d’un autre refuge', async () => {
    sessionUser = { id: 'u1', role: 'shelter', shelter_id: 's1' };
    await request(app.getHttpServer())
      .patch('/api/applications/autre/status')
      .set('Cookie', cookie)
      .send({ status: 'interview' })
      .expect(404);
    expect(queries.some((sql) => sql.includes('adopter_email'))).toBe(false);
  });

  it('refuse à un adoptant les actions réservées au refuge', async () => {
    sessionUser = { id: 'u2', role: 'adopter', shelter_id: null };
    await request(app.getHttpServer())
      .patch('/api/applications/d1/status')
      .set('Cookie', cookie)
      .send({ status: 'validated' })
      .expect(403);
  });

  it('limite les tentatives de connexion', async () => {
    const login = () =>
      request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'camille@example.fr', password: 'mauvais' });
    for (let attempt = 0; attempt < 10; attempt += 1) await login().expect(401);
    await login().expect(429);
  });

  it('envoie les en-têtes de protection', async () => {
    const response = await request(app.getHttpServer()).get('/').expect(200);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});

describe('optionalPastDate', () => {
  it('accepte une date passée et distingue absent, vide et rempli', () => {
    expect(optionalPastDate(undefined, 'Date')).toBeUndefined();
    expect(optionalPastDate('', 'Date')).toBeNull();
    expect(optionalPastDate(null, 'Date')).toBeNull();
    expect(optionalPastDate('2026-06-15', 'Date')).toBe('2026-06-15');
  });

  it('refuse les dates invalides, futures ou trop anciennes', () => {
    for (const value of ['2026-02-30', '15/06/2026', 'hier', 42, '2999-01-01', '1980-01-01']) {
      expect(() => optionalPastDate(value, 'Date')).toThrow();
    }
  });
});

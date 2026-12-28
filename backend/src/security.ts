import {
  BadRequestException,
  HttpException,
  HttpStatus,
  type NestApplicationOptions,
} from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';

export const appOptions = { bodyParser: false } satisfies NestApplicationOptions;

export function allowedOrigins() {
  const origins = (process.env.FRONTEND_URL ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
  if (process.env.NODE_ENV !== 'production') {
    origins.push('http://localhost:3000', 'http://127.0.0.1:3000');
  }
  return origins;
}

/** Réglages de sécurité partagés entre le serveur et les tests e2e. */
export function configureSecurity(app: NestExpressApplication) {
  const origins = allowedOrigins();
  app.disable('x-powered-by');
  // Render place un seul proxy devant l'API : request.ip est l'adresse du client.
  app.set('trust proxy', 1);

  app.use((request: Request, response: Response, next: NextFunction) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    if (process.env.NODE_ENV === 'production') {
      response.setHeader('Strict-Transport-Security', 'max-age=63072000');
    }
    if (request.path.startsWith('/api/auth') || request.path.startsWith('/api/applications')) {
      response.setHeader('Cache-Control', 'private, no-store');
    }

    // Protection CSRF : le cookie de session est SameSite=None en production.
    const origin = request.headers.origin;
    const isWrite = !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
    if (isWrite && origin && !origins.includes(origin)) {
      response.status(HttpStatus.FORBIDDEN).json({ message: 'Origine de la requête refusée' });
      return;
    }
    next();
  });

  app.enableCors({ origin: origins, credentials: true });
  // JSON uniquement : un formulaire HTML d'un autre site ne peut pas être interprété.
  app.useBodyParser('json', { limit: '16kb' });
}

/** Limiteur en mémoire, suffisant tant que l'API tourne sur une seule instance. */
export class RateLimiter {
  private readonly entries = new Map<string, { hits: number; expiresAt: number }>();

  constructor(private readonly windowMs = 15 * 60 * 1000) {}

  hit(key: string, max: number) {
    const now = Date.now();
    const current = this.entries.get(key);
    if (current && current.expiresAt > now) {
      current.hits += 1;
      if (current.hits > max) {
        throw new HttpException(
          'Trop de tentatives. Réessayez dans quelques minutes.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      return;
    }
    for (const [entryKey, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(entryKey);
    }
    this.entries.set(key, { hits: 1, expiresAt: now + this.windowMs });
  }
}

/** Texte nettoyé, ou null si absent ou vide. */
export function optionalText(value: unknown, maxLength: number, label: string) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw new BadRequestException(`${label} invalide`);
  const result = value.trim();
  if (result.length > maxLength) {
    throw new BadRequestException(`${label} : ${maxLength} caractères maximum`);
  }
  return result || null;
}

/** Date AAAA-MM-JJ passée, null pour effacer, undefined si absente. */
export function optionalPastDate(value: unknown, label: string) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new BadRequestException(`${label} invalide`);
  }
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new BadRequestException(`${label} invalide`);
  }
  if (date.getTime() > Date.now() || value < '1990-01-01') {
    throw new BadRequestException(`${label} : date hors limites`);
  }
  return value;
}

export function requiredText(value: unknown, maxLength: number, label: string) {
  const result = optionalText(value, maxLength, label);
  if (!result) throw new BadRequestException(`${label} obligatoire`);
  return result;
}

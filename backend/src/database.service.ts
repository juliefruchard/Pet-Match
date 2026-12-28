import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleDestroy, OnModuleInit {
  readonly pool: Pool;

  constructor() {
    this.pool = new Pool({
      connectionString:
        process.env.DATABASE_URL ??
        'postgresql:///petmatch',
    });
  }

  async onModuleDestroy() {
    await this.pool.end();
  }

  async onModuleInit() {
    await this.initialize();
  }

  async initialize() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS shelters (
        id TEXT PRIMARY KEY,
        external_id TEXT UNIQUE,
        name TEXT NOT NULL,
        siret TEXT UNIQUE,
        address TEXT,
        postal_code TEXT,
        city TEXT,
        latitude DOUBLE PRECISION,
        longitude DOUBLE PRECISION,
        phone TEXT,
        email TEXT,
        website TEXT,
        species TEXT[] DEFAULT '{}',
        source TEXT NOT NULL,
        source_url TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('adopter', 'shelter')),
        shelter_id TEXT REFERENCES shelters(id),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS animals (
        id TEXT PRIMARY KEY,
        external_id TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        species TEXT NOT NULL,
        breed TEXT,
        sex TEXT,
        age_text TEXT,
        age_months INTEGER,
        city TEXT,
        postal_code TEXT,
        description TEXT,
        image_url TEXT,
        source_url TEXT NOT NULL,
        source TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'available',
        shelter_id TEXT REFERENCES shelters(id),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Histoire de l'animal, racontée par le refuge (ajout sans perte de données).
    await this.pool.query(`
      ALTER TABLE animals
        ADD COLUMN IF NOT EXISTS story TEXT,
        ADD COLUMN IF NOT EXISTS arrival_reason TEXT,
        ADD COLUMN IF NOT EXISTS arrived_on DATE;
    `);

    // Besoins renseignés par le refuge, à la base du score de compatibilité.
    await this.pool.query(`
      ALTER TABLE animals ADD COLUMN IF NOT EXISTS needs JSONB;
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS application_dossiers (
        id TEXT PRIMARY KEY,
        adopter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        animal_id TEXT NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
        shelter_id TEXT REFERENCES shelters(id),
        status TEXT NOT NULL DEFAULT 'received'
          CHECK (status IN ('received','complete','interview','visit','validated','refused','withdrawn')),
        compatibility_score INTEGER CHECK (compatibility_score BETWEEN 0 AND 100),
        message TEXT,
        internal_note TEXT,
        meeting_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await this.pool.query(`
      CREATE INDEX IF NOT EXISTS application_dossiers_adopter_idx
      ON application_dossiers(adopter_id);
      CREATE INDEX IF NOT EXISTS application_dossiers_shelter_idx
      ON application_dossiers(shelter_id);
      CREATE INDEX IF NOT EXISTS application_dossiers_status_idx
      ON application_dossiers(status);
    `);
  }
}

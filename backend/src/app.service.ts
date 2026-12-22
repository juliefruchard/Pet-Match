import { Injectable } from '@nestjs/common';
import { DatabaseService } from './database.service.js';
import * as argon2 from 'argon2';
import { createHash, randomBytes, randomUUID } from 'node:crypto';

@Injectable()
export class AppService {
  constructor(private readonly database: DatabaseService) {}

  getHello(): string {
    return 'Pet Match API';
  }

  async getAnimals(limit = 50) {
    const result = await this.database.pool.query(
      `SELECT a.*, s.name AS shelter_name, s.city AS shelter_city,
              s.latitude AS shelter_latitude, s.longitude AS shelter_longitude
       FROM animals a
       LEFT JOIN shelters s ON s.id = a.shelter_id
       WHERE a.status = 'available'
       ORDER BY a.updated_at DESC
       LIMIT $1`,
      [limit],
    );
    return result.rows;
  }

  async getShelters(limit = 100) {
    const result = await this.database.pool.query(
      `SELECT * FROM shelters ORDER BY updated_at DESC LIMIT $1`,
      [limit],
    );
    return result.rows;
  }

  async createAnimal(
    token: string | undefined,
    input: {
      name: string;
      species: string;
      breed?: string;
      sex?: string;
      ageText?: string;
      description?: string;
      status?: string;
    },
  ) {
    const user = await this.getSession(token);
    if (!user || user.role !== 'shelter') throw new Error('Accès refuge requis');
    if (!user.shelter_id) throw new Error('Compte refuge non rattache à une structure');
    if (!input.name?.trim() || !input.species?.trim()) {
      throw new Error('Le prénom et l’espèce sont obligatoires');
    }
    const id = randomUUID();
    await this.database.pool.query(
      `INSERT INTO animals (
         id,external_id,name,species,breed,sex,age_text,description,
         source_url,source,status,shelter_id,updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'petmatch',$10,$11,NOW())`,
      [
        id,
        `petmatch-${id}`,
        input.name.trim(),
        input.species.trim(),
        input.breed?.trim() ?? null,
        input.sex?.trim() ?? null,
        input.ageText?.trim() ?? null,
        input.description?.trim() ?? null,
        `petmatch://animal/${id}`,
        input.status ?? 'available',
        user.shelter_id,
      ],
    );
    const result = await this.database.pool.query(
      `SELECT * FROM animals WHERE id=$1`,
      [id],
    );
    return result.rows[0];
  }

  async updateAnimal(
    token: string | undefined,
    id: string,
    input: {
      name?: string;
      species?: string;
      breed?: string;
      sex?: string;
      ageText?: string;
      description?: string;
      status?: string;
    },
  ) {
    const user = await this.getSession(token);
    if (!user || user.role !== 'shelter') throw new Error('Accès refuge requis');
    if (!user.shelter_id) throw new Error('Compte refuge non rattache à une structure');
    await this.database.pool.query(
      `UPDATE animals SET
         name=COALESCE($1,name), species=COALESCE($2,species),
         breed=COALESCE($3,breed), sex=COALESCE($4,sex),
         age_text=COALESCE($5,age_text), description=COALESCE($6,description),
         status=COALESCE($7,status), updated_at=NOW()
       WHERE id=$8 AND shelter_id=$9`,
      [
        input.name?.trim() ?? null,
        input.species?.trim() ?? null,
        input.breed?.trim() ?? null,
        input.sex?.trim() ?? null,
        input.ageText?.trim() ?? null,
        input.description?.trim() ?? null,
        input.status ?? null,
        id,
        user.shelter_id,
      ],
    );
    const result = await this.database.pool.query(`SELECT * FROM animals WHERE id=$1`, [id]);
    return result.rows[0] ?? null;
  }

  async register(input: {
    name: string;
    email: string;
    password: string;
    role?: 'adopter' | 'shelter';
  }) {
    if (!input.name?.trim() || !input.email?.includes('@') || input.password?.length < 8) {
      throw new Error('Informations d’inscription invalides');
    }
    const role = 'adopter';
    const passwordHash = await argon2.hash(input.password);
    const id = randomUUID();
    await this.database.pool.query(
      `INSERT INTO users (id, name, email, password_hash, role)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (email) DO NOTHING`,
      [id, input.name.trim(), input.email.trim().toLowerCase(), passwordHash, role],
    );
    const user = await this.database.pool.query(
      `SELECT id,name,email,role,shelter_id,created_at FROM users WHERE email=$1`,
      [input.email.trim().toLowerCase()],
    );
    if (user.rowCount !== 1) throw new Error('Cet e-mail est déjà utilisé');
    return user.rows[0];
  }

  async createSession(userId: string) {
    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    await this.database.pool.query(
      `INSERT INTO sessions (token_hash,user_id,expires_at)
       VALUES ($1,$2,NOW() + INTERVAL '30 days')`,
      [tokenHash, userId],
    );
    return token;
  }

  async login(email: string, password: string, expectedRole?: 'adopter' | 'shelter') {
    const result = await this.database.pool.query(
      `SELECT id,name,email,password_hash,role,shelter_id,created_at
       FROM users WHERE email=$1`,
      [email.trim().toLowerCase()],
    );
    const user = result.rows[0];
    if (!user || !(await argon2.verify(user.password_hash, password))) {
      throw new Error('Identifiants incorrects');
    }
    if (expectedRole && user.role !== expectedRole) {
      throw new Error('Cet accès ne correspond pas à votre profil');
    }
    const token = await this.createSession(user.id);
    const { password_hash: _passwordHash, ...publicUser } = user;
    return { token, user: publicUser };
  }

  async getSession(token?: string) {
    if (!token) return null;
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const result = await this.database.pool.query(
      `SELECT u.id,u.name,u.email,u.role,u.shelter_id,u.created_at
       FROM sessions s
       JOIN users u ON u.id=s.user_id
       WHERE s.token_hash=$1 AND s.expires_at > NOW()`,
      [tokenHash],
    );
    return result.rows[0] ?? null;
  }

  async logout(token?: string) {
    if (!token) return;
    const tokenHash = createHash('sha256').update(token).digest('hex');
    await this.database.pool.query(`DELETE FROM sessions WHERE token_hash=$1`, [tokenHash]);
  }

  async createApplication(
    adopterId: string,
    input: { animalId: string; message?: string; compatibilityScore?: number },
  ) {
    const animal = await this.database.pool.query(
      `SELECT id,shelter_id FROM animals WHERE id=$1`,
      [input.animalId],
    );
    if (animal.rowCount !== 1) throw new Error('Animal introuvable');
    const id = randomUUID();
    await this.database.pool.query(
      `INSERT INTO application_dossiers
       (id,adopter_id,animal_id,shelter_id,status,compatibility_score,message)
       VALUES ($1,$2,$3,$4,'received',$5,$6)`,
      [
        id,
        adopterId,
        input.animalId,
        animal.rows[0].shelter_id,
        input.compatibilityScore ?? null,
        input.message?.trim() ?? null,
      ],
    );
    return this.getApplicationById(id);
  }

  async createApplicationFromToken(
    token: string | undefined,
    input: { animalId: string; message?: string; compatibilityScore?: number },
  ) {
    const user = await this.getSession(token);
    if (!user || user.role !== 'adopter') {
      throw new Error('Authentification adoptant requise');
    }
    return this.createApplication(user.id, input);
  }

  async getApplicationById(id: string) {
    const result = await this.database.pool.query(
      `SELECT d.*, a.name AS animal_name, a.species AS animal_species,
              u.name AS adopter_name, u.email AS adopter_email,
              s.name AS shelter_name
       FROM application_dossiers d
       JOIN animals a ON a.id=d.animal_id
       JOIN users u ON u.id=d.adopter_id
       LEFT JOIN shelters s ON s.id=d.shelter_id
       WHERE d.id=$1`,
      [id],
    );
    return result.rows[0] ?? null;
  }

  async getApplications(token?: string) {
    const user = await this.getSession(token);
    if (!user) throw new Error('Authentification requise');
    const result = user.role === 'shelter'
      ? await this.database.pool.query(
          `SELECT d.*,a.name AS animal_name,a.species AS animal_species,
                  u.name AS adopter_name,u.email AS adopter_email
           FROM application_dossiers d
           JOIN animals a ON a.id=d.animal_id
           JOIN users u ON u.id=d.adopter_id
           WHERE d.shelter_id=$1
           ORDER BY d.created_at DESC`,
          [user.shelter_id],
        )
      : await this.database.pool.query(
          `SELECT d.*,a.name AS animal_name,a.species AS animal_species,
                  s.name AS shelter_name
           FROM application_dossiers d
           JOIN animals a ON a.id=d.animal_id
           LEFT JOIN shelters s ON s.id=d.shelter_id
           WHERE d.adopter_id=$1
           ORDER BY d.created_at DESC`,
          [user.id],
        );
    return result.rows;
  }

  async updateApplicationStatus(
    token: string | undefined,
    id: string,
    status: string,
    internalNote?: string,
  ) {
    const allowed = ['received','complete','interview','visit','validated','refused','withdrawn'];
    if (!allowed.includes(status)) throw new Error('Statut de dossier invalide');
    const user = await this.getSession(token);
    if (!user || user.role !== 'shelter') throw new Error('Accès refuge requis');
    if (!user.shelter_id) throw new Error('Compte refuge non rattache à une structure');
    await this.database.pool.query(
      `UPDATE application_dossiers
       SET status=$1, internal_note=COALESCE($2,internal_note), updated_at=NOW()
       WHERE id=$3 AND shelter_id=$4`,
      [status, internalNote?.trim() ?? null, id, user.shelter_id],
    );
    return this.getApplicationById(id);
  }
}

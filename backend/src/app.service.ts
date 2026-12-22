import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { DatabaseService } from './database.service.js';
import * as argon2 from 'argon2';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { optionalPastDate, optionalText, requiredText } from './security.js';

const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;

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
    const user = await this.requireShelter(token);
    const id = randomUUID();
    await this.database.pool.query(
      `INSERT INTO animals (
         id,external_id,name,species,breed,sex,age_text,description,
         source_url,source,status,shelter_id,updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'petmatch',$10,$11,NOW())`,
      [
        id,
        `petmatch-${id}`,
        requiredText(input.name, 80, 'Prénom'),
        requiredText(input.species, 80, 'Espèce'),
        ...this.readAnimalDetails(input),
        `petmatch://animal/${id}`,
        optionalText(input.status, 40, 'Statut') ?? 'available',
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
      story?: string | null;
      arrivalReason?: string | null;
      arrivedOn?: string | null;
    },
  ) {
    const user = await this.requireShelter(token);
    // Histoire : un champ absent est conservé, un champ vide est effacé.
    const arrivedOn = optionalPastDate(input.arrivedOn, "Date d'arrivée");
    const result = await this.database.pool.query(
      `UPDATE animals SET
         name=COALESCE($1,name), species=COALESCE($2,species),
         breed=COALESCE($3,breed), sex=COALESCE($4,sex),
         age_text=COALESCE($5,age_text), description=COALESCE($6,description),
         status=COALESCE($7,status),
         story=CASE WHEN $10::boolean THEN $11 ELSE story END,
         arrival_reason=CASE WHEN $12::boolean THEN $13 ELSE arrival_reason END,
         arrived_on=CASE WHEN $14::boolean THEN $15::date ELSE arrived_on END,
         updated_at=NOW()
       WHERE id=$8 AND shelter_id=$9
       RETURNING *`,
      [
        optionalText(input.name, 80, 'Prénom'),
        optionalText(input.species, 80, 'Espèce'),
        ...this.readAnimalDetails(input),
        optionalText(input.status, 40, 'Statut'),
        id,
        user.shelter_id,
        input.story !== undefined,
        optionalText(input.story, 3000, 'Histoire'),
        input.arrivalReason !== undefined,
        optionalText(input.arrivalReason, 120, "Raison de l'arrivée"),
        arrivedOn !== undefined,
        arrivedOn ?? null,
      ],
    );
    if (!result.rows[0]) throw new NotFoundException('Animal introuvable');
    return result.rows[0];
  }

  private readAnimalDetails(input: {
    breed?: string;
    sex?: string;
    ageText?: string;
    description?: string;
  }) {
    return [
      optionalText(input.breed, 120, 'Race'),
      optionalText(input.sex, 40, 'Sexe'),
      optionalText(input.ageText, 80, 'Âge'),
      optionalText(input.description, 5000, 'Description'),
    ];
  }

  private async requireShelter(token?: string) {
    const user = await this.getSession(token);
    if (!user) throw new UnauthorizedException('Authentification requise');
    if (user.role !== 'shelter') throw new ForbiddenException('Accès refuge requis');
    if (!user.shelter_id) {
      throw new ForbiddenException('Compte refuge non rattaché à une structure');
    }
    return user;
  }

  async register(input: { name?: string; email?: string; password?: string }) {
    const name = requiredText(input.name, 80, 'Prénom');
    const email = requiredText(input.email, 254, 'Adresse e-mail').toLowerCase();
    const { password } = input;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Adresse e-mail invalide');
    }
    if (
      typeof password !== 'string' ||
      password.length < PASSWORD_MIN ||
      password.length > PASSWORD_MAX
    ) {
      throw new BadRequestException(
        `Le mot de passe doit contenir entre ${PASSWORD_MIN} et ${PASSWORD_MAX} caractères`,
      );
    }
    const user = await this.database.pool.query(
      `INSERT INTO users (id, name, email, password_hash, role)
       VALUES ($1,$2,$3,$4,'adopter')
       ON CONFLICT (email) DO NOTHING
       RETURNING id,name,email,role,shelter_id,created_at`,
      [randomUUID(), name, email, await argon2.hash(password)],
    );
    // Ne jamais renvoyer le compte existant : il appartient à quelqu'un d'autre.
    if (!user.rows[0]) throw new ConflictException('Cet e-mail est déjà utilisé');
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
    if (typeof password !== 'string' || password.length > PASSWORD_MAX) {
      throw new UnauthorizedException('Identifiants incorrects');
    }
    const result = await this.database.pool.query(
      `SELECT id,name,email,password_hash,role,shelter_id,created_at
       FROM users WHERE email=$1`,
      [email.trim().toLowerCase()],
    );
    const user = result.rows[0];
    if (!(await this.verifyPassword(password, user?.password_hash)) || !user) {
      throw new UnauthorizedException('Identifiants incorrects');
    }
    if (expectedRole && user.role !== expectedRole) {
      throw new ForbiddenException('Cet accès ne correspond pas à votre profil');
    }
    const token = await this.createSession(user.id);
    const { password_hash: _passwordHash, ...publicUser } = user;
    return { token, user: publicUser };
  }

  /**
   * Sans compte correspondant, calcule quand même une empreinte pour que le
   * temps de réponse ne révèle pas si une adresse e-mail est inscrite.
   */
  private async verifyPassword(password: string, passwordHash?: string) {
    if (!passwordHash?.startsWith('$argon2')) {
      await argon2.hash(password);
      return false;
    }
    return argon2.verify(passwordHash, password);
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
    const animalId = requiredText(input.animalId, 100, 'Animal');
    const message = optionalText(input.message, 2000, 'Message');
    const score = Number.isFinite(input.compatibilityScore)
      ? Math.round(Math.min(Math.max(input.compatibilityScore as number, 0), 100))
      : null;
    const animal = await this.database.pool.query(
      `SELECT id,shelter_id FROM animals WHERE id=$1`,
      [animalId],
    );
    if (animal.rowCount !== 1) throw new NotFoundException('Animal introuvable');
    const id = randomUUID();
    await this.database.pool.query(
      `INSERT INTO application_dossiers
       (id,adopter_id,animal_id,shelter_id,status,compatibility_score,message)
       VALUES ($1,$2,$3,$4,'received',$5,$6)`,
      [
        id,
        adopterId,
        animalId,
        animal.rows[0].shelter_id,
        score,
        message,
      ],
    );
    const { internal_note: _internalNote, ...application } = await this.getApplicationById(id);
    return application;
  }

  async createApplicationFromToken(
    token: string | undefined,
    input: { animalId: string; message?: string; compatibilityScore?: number },
  ) {
    const user = await this.getSession(token);
    if (!user) throw new UnauthorizedException('Authentification requise');
    if (user.role !== 'adopter') throw new ForbiddenException('Accès adoptant requis');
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
    if (!user) throw new UnauthorizedException('Authentification requise');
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
          // La note interne du refuge n'est jamais renvoyée à l'adoptant.
          `SELECT d.id,d.animal_id,d.shelter_id,d.status,d.compatibility_score,d.message,
                  d.meeting_at,d.created_at,d.updated_at,
                  a.name AS animal_name,a.species AS animal_species,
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
    if (!allowed.includes(status)) throw new BadRequestException('Statut de dossier invalide');
    const user = await this.requireShelter(token);
    const note = optionalText(internalNote, 2000, 'Note interne');
    const result = await this.database.pool.query(
      `UPDATE application_dossiers
       SET status=$1, internal_note=COALESCE($2,internal_note), updated_at=NOW()
       WHERE id=$3 AND shelter_id=$4`,
      [status, note, id, user.shelter_id],
    );
    if (result.rowCount !== 1) throw new NotFoundException('Dossier introuvable');
    return this.getApplicationById(id);
  }
}

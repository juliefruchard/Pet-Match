import { Injectable } from '@nestjs/common';
import { DatabaseService } from './database.service.js';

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
}

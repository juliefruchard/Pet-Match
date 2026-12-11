import { Controller, Get, Query } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('api/animals')
  getAnimals(@Query('limit') limit = '50') {
    return this.appService.getAnimals(Math.min(Number(limit) || 50, 100));
  }

  @Get('api/shelters')
  getShelters(@Query('limit') limit = '100') {
    return this.appService.getShelters(Math.min(Number(limit) || 100, 500));
  }
}

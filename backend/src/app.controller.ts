import { Body, Controller, Get, Headers, Param, Patch, Post, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AppService } from './app.service.js';
import { RateLimiter } from './security.js';

@Controller()
export class AppController {
  private readonly limiter = new RateLimiter();

  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('api/animals')
  getAnimals(@Query('limit') limit = '50') {
    return this.appService.getAnimals(this.readLimit(limit, 50, 100));
  }

  @Get('api/shelters')
  getShelters(@Query('limit') limit = '100') {
    return this.appService.getShelters(this.readLimit(limit, 100, 500));
  }

  @Post('api/animals')
  createAnimal(
    @Headers('cookie') cookie: string | undefined,
    @Body() body: {
      name: string;
      species: string;
      breed?: string;
      sex?: string;
      ageText?: string;
      description?: string;
      status?: string;
    },
  ) {
    return this.appService.createAnimal(this.readSessionCookie(cookie), body ?? {});
  }

  @Patch('api/animals/:id')
  updateAnimal(
    @Headers('cookie') cookie: string | undefined,
    @Param('id') id: string,
    @Body() body: {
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
    return this.appService.updateAnimal(this.readSessionCookie(cookie), id, body ?? {});
  }

  @Post('api/auth/register')
  async register(
    @Req() request: Request,
    @Body() body: { name: string; email: string; password: string },
  ) {
    this.limiter.hit(`register|${request.ip}`, 10);
    return { user: await this.appService.register(body ?? {}) };
  }

  @Post('api/auth/login')
  async login(
    @Req() request: Request,
    @Body() body: { email: string; password: string; role?: 'adopter' | 'shelter' },
    @Res({ passthrough: true }) response: Response,
  ) {
    const email = String(body?.email ?? '').trim().toLowerCase().slice(0, 254);
    this.limiter.hit(`login|${request.ip}`, 40);
    this.limiter.hit(`login|${request.ip}|${email}`, 10);
    const result = await this.appService.login(email, body?.password, body?.role);
    response.cookie('petmatch_session', result.token, {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: '/',
    });
    return { user: result.user };
  }

  @Post('api/auth/logout')
  async logout(
    @Headers('cookie') cookie: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token = this.readSessionCookie(cookie);
    await this.appService.logout(token);
    response.clearCookie('petmatch_session', { path: '/' });
    return { success: true };
  }

  @Get('api/auth/me')
  async me(@Headers('cookie') cookie: string | undefined) {
    const user = await this.appService.getSession(this.readSessionCookie(cookie));
    return { user };
  }

  @Post('api/applications')
  createApplication(
    @Headers('cookie') cookie: string | undefined,
    @Body() body: { animalId: string; message?: string; compatibilityScore?: number },
  ) {
    return this.appService.createApplicationFromToken(this.readSessionCookie(cookie), body ?? {});
  }

  @Get('api/applications')
  getApplications(@Headers('cookie') cookie: string | undefined) {
    return this.appService.getApplications(this.readSessionCookie(cookie));
  }

  @Patch('api/applications/:id/status')
  updateApplicationStatus(
    @Headers('cookie') cookie: string | undefined,
    @Param('id') id: string,
    @Body() body: { status: string; internalNote?: string },
  ) {
    return this.appService.updateApplicationStatus(
      this.readSessionCookie(cookie),
      id,
      body?.status,
      body?.internalNote,
    );
  }

  private readLimit(value: string, fallback: number, max: number) {
    const limit = Number.parseInt(value, 10);
    return Number.isFinite(limit) ? Math.min(Math.max(limit, 1), max) : fallback;
  }

  private readSessionCookie(cookie?: string) {
    return cookie
      ?.split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith('petmatch_session='))
      ?.slice('petmatch_session='.length);
  }
}

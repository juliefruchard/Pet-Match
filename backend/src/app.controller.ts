import { Body, Controller, Get, Headers, Param, Patch, Post, Query, Res, UnauthorizedException } from '@nestjs/common';
import type { Response } from 'express';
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
    return this.appService.createAnimal(this.readSessionCookie(cookie), body);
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
    },
  ) {
    return this.appService.updateAnimal(this.readSessionCookie(cookie), id, body);
  }

  @Post('api/auth/register')
  async register(
    @Body() body: { name: string; email: string; password: string },
  ) {
    try {
      const user = await this.appService.register(body);
      return { user };
    } catch (error) {
      throw new UnauthorizedException(error instanceof Error ? error.message : 'Inscription impossible');
    }
  }

  @Post('api/auth/login')
  async login(
    @Body() body: { email: string; password: string; role?: 'adopter' | 'shelter' },
    @Res({ passthrough: true }) response: Response,
  ) {
    try {
      const result = await this.appService.login(body.email, body.password, body.role);
      response.cookie('petmatch_session', result.token, {
        httpOnly: true,
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 30 * 24 * 60 * 60 * 1000,
        path: '/',
      });
      return { user: result.user };
    } catch (error) {
      throw new UnauthorizedException(error instanceof Error ? error.message : 'Connexion impossible');
    }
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
    return this.appService.createApplicationFromToken(this.readSessionCookie(cookie), body);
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
      body.status,
      body.internalNote,
    );
  }

  private readSessionCookie(cookie?: string) {
    return cookie
      ?.split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith('petmatch_session='))
      ?.slice('petmatch_session='.length);
  }
}

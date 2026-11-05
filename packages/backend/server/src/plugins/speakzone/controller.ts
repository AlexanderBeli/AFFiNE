import { timingSafeEqual } from 'node:crypto';

import { Body, Controller, Headers, HttpCode, Post } from '@nestjs/common';

import { BadRequest, NotFound } from '../../base';
import { Public } from '../../core/auth';
import { SpeakzoneService } from './service';

function tokenMatches(header: string | undefined, token: string) {
  const got = Buffer.from(header ?? '');
  const want = Buffer.from(`Bearer ${token}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

// no token configured or a wrong one — the endpoints do not exist
function authorize(header: string | undefined) {
  const token = process.env.SPEAKZONE_HANDOVER_TOKEN;
  if (!token || !tokenMatches(header, token)) {
    throw new NotFound();
  }
}

@Public()
@Controller('/api/speakzone')
export class SpeakzoneController {
  constructor(private readonly service: SpeakzoneService) {}

  @Post('/close-account')
  @HttpCode(200)
  async closeAccount(
    @Headers('authorization') authorization: string | undefined,
    @Body() body: { email?: unknown; newEmail?: unknown }
  ) {
    authorize(authorization);
    const { email, newEmail } = body ?? {};
    if (
      typeof email !== 'string' ||
      typeof newEmail !== 'string' ||
      !email.includes('@') ||
      !newEmail.includes('@')
    ) {
      throw new BadRequest('email and newEmail are required');
    }
    return await this.service.closeAccount(email, newEmail);
  }

  @Post('/sync-role')
  @HttpCode(200)
  async syncRole(
    @Headers('authorization') authorization: string | undefined,
    @Body() body: { email?: unknown; role?: unknown; allowed?: unknown }
  ) {
    authorize(authorization);
    const { email, role, allowed } = body ?? {};
    if (
      typeof email !== 'string' ||
      !email.includes('@') ||
      (role !== null && typeof role !== 'string') ||
      typeof allowed !== 'boolean'
    ) {
      throw new BadRequest('email, role and allowed are required');
    }
    return await this.service.syncRole(email, role, allowed);
  }
}

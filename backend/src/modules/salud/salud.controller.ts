import { Controller, Get } from '@nestjs/common';
import { SkipTransform } from '../../common/decorators/skip-transform.decorator.js';

@Controller('health')
export class SaludController {
  @Get()
  @SkipTransform()
  health(): { status: 'ok' } {
    return { status: 'ok' };
  }
}

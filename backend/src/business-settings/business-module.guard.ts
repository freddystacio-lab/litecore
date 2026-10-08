import {
  CanActivate,
  ConflictException,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service';
import { BUSINESS_MODULE_KEY } from './business-module.decorator';
import {
  BusinessModuleKey,
  businessModuleDefaults,
  businessModuleFields,
} from './business-module.types';

@Injectable()
export class BusinessModuleGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredModule = this.reflector.getAllAndOverride<BusinessModuleKey>(
      BUSINESS_MODULE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredModule) {
      return true;
    }

    const field = businessModuleFields[requiredModule];
    const settings = await this.prisma.businessSettings.findUnique({
      where: { id: 'default' },
      select: { [field]: true },
    });
    const enabled =
      settings?.[field] ?? businessModuleDefaults[requiredModule];

    if (enabled) {
      return true;
    }

    throw new ConflictException({
      code: 'BUSINESS_MODULE_DISABLED',
      message: `The ${requiredModule} business module is disabled.`,
      details: {
        module: requiredModule,
      },
    });
  }
}

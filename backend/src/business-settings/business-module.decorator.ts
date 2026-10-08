import { SetMetadata } from '@nestjs/common';
import { BusinessModuleKey } from './business-module.types';

export const BUSINESS_MODULE_KEY = 'business.module';

export const RequiresBusinessModule = (module: BusinessModuleKey) =>
  SetMetadata(BUSINESS_MODULE_KEY, module);

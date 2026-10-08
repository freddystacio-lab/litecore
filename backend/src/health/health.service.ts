import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check() {
    const database = await this.prisma.$queryRaw<
      Array<{ database_name: string; current_user: string }>
    >`select current_database() as database_name, current_user`;

    return {
      status: 'ok',
      database: {
        status: 'ok',
        name: database[0]?.database_name,
        user: database[0]?.current_user,
      },
      timestamp: new Date().toISOString(),
    };
  }
}

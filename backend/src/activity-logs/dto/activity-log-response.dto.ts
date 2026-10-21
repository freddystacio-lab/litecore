import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ActivityLogEntityType } from '@prisma/client';

class ActivityLogActorUserResponseDto {
  @ApiProperty({
    example: 'cmuser12340000xyz9876abcd',
  })
  id!: string;

  @ApiProperty({
    example: 'Administrador Demo',
  })
  name!: string;
}

export class ActivityLogResponseDto {
  @ApiProperty({
    example: 'cmactivity12340000xyz9876abcd',
  })
  id!: string;

  @ApiProperty({
    enum: ActivityLogEntityType,
    enumName: 'ActivityLogEntityType',
    example: ActivityLogEntityType.SUBJECT,
  })
  entityType!: ActivityLogEntityType;

  @ApiProperty({
    example: 'demo-pet-luna',
  })
  entityId!: string;

  @ApiPropertyOptional({
    example: 'cmuser12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  actorUserId!: string | null;

  @ApiPropertyOptional({
    nullable: true,
    type: ActivityLogActorUserResponseDto,
  })
  actorUser!: ActivityLogActorUserResponseDto | null;

  @ApiProperty({
    example: 'pet.created',
  })
  action!: string;

  @ApiProperty({
    example: 'Se creo la mascota Luna.',
  })
  title!: string;

  @ApiPropertyOptional({
    example: 'Cambio visible para el equipo.',
    nullable: true,
    type: String,
  })
  description!: string | null;

  @ApiPropertyOptional({
    additionalProperties: true,
    nullable: true,
    type: Object,
  })
  metadata!: Record<string, unknown> | null;

  @ApiProperty({
    example: '2026-06-03T18:30:00.000Z',
    format: 'date-time',
    type: String,
  })
  createdAt!: Date;
}

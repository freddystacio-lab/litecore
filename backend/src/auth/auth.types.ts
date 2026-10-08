import { UserRole } from '@prisma/client';

export type AuthRole = UserRole;

export type JwtPayload = {
  sub: string;
  email: string;
  role: UserRole;
  jti?: string;
  exp?: number;
  iat?: number;
};

export type AuthenticatedUser = {
  id: string;
  email: string;
  role: UserRole;
  accessTokenJti: string;
  accessTokenExpiresAt: Date;
};

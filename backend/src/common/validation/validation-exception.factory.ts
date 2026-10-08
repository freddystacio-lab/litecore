import { BadRequestException } from '@nestjs/common';
import { ValidationError } from 'class-validator';

type ValidationErrorDetail = {
  field: string;
  messages: string[];
};

export function createValidationException(
  errors: ValidationError[],
): BadRequestException {
  return new BadRequestException({
    code: 'VALIDATION_ERROR',
    message: 'Request validation failed.',
    details: flattenValidationErrors(errors),
  });
}

function flattenValidationErrors(
  errors: ValidationError[],
  parentPath = '',
): ValidationErrorDetail[] {
  return errors.flatMap((error) => {
    const fieldPath = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;

    const ownMessages = Object.values(error.constraints ?? {});
    const ownDetails =
      ownMessages.length > 0
        ? [
            {
              field: fieldPath,
              messages: ownMessages,
            },
          ]
        : [];

    return [
      ...ownDetails,
      ...flattenValidationErrors(error.children ?? [], fieldPath),
    ];
  });
}


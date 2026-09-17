import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

import { sanitizeRequestUrl } from '../utils/safe-request-url.util';

interface NormalizedError {
  status: number;
  message: string | string[];
  error: string;
}

/** Safe client-facing publish checklist entries from application code. */
export interface ClientValidationIssue {
  field: string;
  message: string;
}

/** Postgres error codes we can translate into something a client can act on. */
const PG_UNIQUE_VIOLATION = '23505';
const PG_FOREIGN_KEY_VIOLATION = '23503';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<Request>();
    const response = context.getResponse<Response>();

    const { status, message, error } = this.normalize(exception);
    const issues = this.extractValidationIssues(exception);
    const safePath = sanitizeRequestUrl(request.url);

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${safePath} -> ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else {
      this.logger.warn(
        `${request.method} ${safePath} -> ${status}: ${JSON.stringify(message)}`,
      );
    }

    response.status(status).json({
      statusCode: status,
      message,
      error,
      path: safePath,
      timestamp: new Date().toISOString(),
      ...(issues.length ? { issues } : {}),
    });
  }

  /**
   * Preserves structured validation issues (e.g. publish checklist) without
   * changing the established error envelope fields.
   */
  private extractValidationIssues(exception: unknown): ClientValidationIssue[] {
    if (!(exception instanceof HttpException)) {
      return [];
    }

    const payload = exception.getResponse();

    if (typeof payload !== 'object' || payload === null) {
      return [];
    }

    const rawIssues = (payload as { issues?: unknown }).issues;

    if (!Array.isArray(rawIssues)) {
      return [];
    }

    return rawIssues.filter(this.isClientValidationIssue);
  }

  private isClientValidationIssue(
    value: unknown,
  ): value is ClientValidationIssue {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const issue = value as { field?: unknown; message?: unknown };

    return (
      typeof issue.field === 'string' &&
      typeof issue.message === 'string' &&
      issue.field.length > 0 &&
      issue.message.length > 0 &&
      issue.message.length <= 500
    );
  }

  private normalize(exception: unknown): NormalizedError {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();

      if (typeof payload === 'string') {
        return { status, message: payload, error: exception.name };
      }

      const body = payload as { message?: string | string[]; error?: string };

      return {
        status,
        message: body.message ?? exception.message,
        error: body.error ?? exception.name,
      };
    }

    if (exception instanceof QueryFailedError) {
      return this.normalizeDatabaseError(exception as QueryFailedError<Error>);
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'An unexpected error occurred',
      error: 'Internal Server Error',
    };
  }

  private normalizeDatabaseError(
    exception: QueryFailedError<Error>,
  ): NormalizedError {
    const code = (exception as unknown as { code?: string }).code;

    if (code === PG_UNIQUE_VIOLATION) {
      return {
        status: HttpStatus.CONFLICT,
        message: 'A record with these details already exists',
        error: 'Conflict',
      };
    }

    if (code === PG_FOREIGN_KEY_VIOLATION) {
      return {
        status: HttpStatus.BAD_REQUEST,
        message: 'Referenced record does not exist',
        error: 'Bad Request',
      };
    }

    // Never leak raw SQL or column names to the client.
    this.logger.error(`Unhandled database error ${code}`, exception.stack);

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'A database error occurred',
      error: 'Internal Server Error',
    };
  }
}

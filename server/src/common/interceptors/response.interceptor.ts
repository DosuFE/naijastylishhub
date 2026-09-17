import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Response } from 'express';
import { Observable, map } from 'rxjs';

import { ApiResponseShape } from '../interfaces/paginated-result.interface';

interface HandlerEnvelope {
  message?: string;
  data?: unknown;
}

/**
 * Normalises every successful response to `{ statusCode, message, data }`.
 *
 * A handler may return the bare payload, or an object carrying its own
 * `message`/`data` to override the default wording. Returning `{ data }`
 * avoids the payload being nested twice.
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiResponseShape<unknown>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiResponseShape<unknown>> {
    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      map((payload) => {
        const envelope = this.unwrap(payload);

        return {
          statusCode: response.statusCode,
          message: envelope.message,
          data: envelope.data,
        };
      }),
    );
  }

  private unwrap(payload: unknown): { message: string; data: unknown } {
    const fallback = 'Request successful';

    if (
      payload !== null &&
      typeof payload === 'object' &&
      !Array.isArray(payload) &&
      'data' in payload
    ) {
      const envelope = payload as HandlerEnvelope;

      return {
        message: envelope.message ?? fallback,
        data: envelope.data ?? null,
      };
    }

    return { message: fallback, data: payload ?? null };
  }
}

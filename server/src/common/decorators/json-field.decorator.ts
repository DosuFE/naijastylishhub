import { Transform } from 'class-transformer';

/**
 * Parses a field that arrives as a JSON string.
 *
 * `multipart/form-data` has no notion of types — every text part is a string —
 * so structured fields such as `variants` or `tags` are sent as JSON and
 * decoded here, before `class-validator` runs against the real shape.
 *
 * Malformed JSON is passed through untouched rather than throwing, so the
 * failure surfaces as a normal validation error naming the field instead of a
 * generic 500 from the transform layer.
 */
export const JsonField = (): PropertyDecorator =>
  Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') {
      return value;
    }

    try {
      return JSON.parse(value) as unknown;
    } catch {
      return value;
    }
  });

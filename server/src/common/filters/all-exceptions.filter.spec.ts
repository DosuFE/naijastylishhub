import { UnprocessableEntityException } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';

import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  function createHost(): {
    host: ArgumentsHost;
    json: jest.Mock;
    status: jest.Mock;
  } {
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));

    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ url: '/api/v1/admin/products/abc/publish' }),
        getResponse: () => ({ status }),
      }),
    } as unknown as ArgumentsHost;

    return { host, json, status };
  }

  it('preserves publish checklist issues on 422 responses', () => {
    const { host, json, status } = createHost();

    filter.catch(
      new UnprocessableEntityException({
        message: 'This listing is not ready to publish',
        issues: [
          { field: 'images', message: 'Add at least one photograph' },
          {
            field: 'description',
            message: 'Describe the piece — fabric, fit and finishing',
          },
        ],
      }),
      host,
    );

    expect(status).toHaveBeenCalledWith(422);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 422,
        message: 'This listing is not ready to publish',
        issues: [
          { field: 'images', message: 'Add at least one photograph' },
          {
            field: 'description',
            message: 'Describe the piece — fabric, fit and finishing',
          },
        ],
      }),
    );
  });

  it('omits issues when the exception payload has none', () => {
    const { host, json } = createHost();

    filter.catch(new UnprocessableEntityException('Validation failed'), host);

    expect(json).toHaveBeenCalledWith(
      expect.not.objectContaining({
        issues: expect.anything(),
      }),
    );
  });
});

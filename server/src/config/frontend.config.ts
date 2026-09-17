import { registerAs } from '@nestjs/config';

import { normalizeFrontendUrl } from './env-validation.helpers';

export default registerAs('frontend', () => ({
  url: normalizeFrontendUrl(
    process.env.FRONTEND_URL ?? 'http://localhost:3000',
  ),
}));

import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class DevOnlyGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(_context: ExecutionContext): boolean {
    const environment = this.configService.get<string>(
      'app.environment',
      'development',
    );

    if (environment !== 'development' && environment !== 'test') {
      throw new NotFoundException();
    }

    return true;
  }
}

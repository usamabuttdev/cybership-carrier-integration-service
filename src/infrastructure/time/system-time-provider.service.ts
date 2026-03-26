import { Injectable } from '@nestjs/common';
import type { TimeProvider } from './time-provider.interface';

@Injectable()
export class SystemTimeProvider implements TimeProvider {
  now(): Date {
    return new Date();
  }
}

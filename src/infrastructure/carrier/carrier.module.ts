import { Module } from '@nestjs/common';
import { ConfigFacadeModule } from '../../config/config.module';
import { CarrierRegistryService } from './carrier-registry.service';
import { CARRIER_OPERATION_HANDLERS } from './carrier.tokens';
import { UpsAuthService } from './ups/ups-auth.service';
import { UpsRateService } from './ups/ups-rate.service';
import { HTTP_CLIENT, TIME_PROVIDER } from './ups/ups.tokens';
import { AxiosHttpClientService } from '../http/axios-http-client.service';
import { SystemTimeProvider } from '../time/system-time-provider.service';
import type { CarrierOperationHandler } from '../../domain/carrier/carrier-operation-handler.interface';

@Module({
  imports: [ConfigFacadeModule],
  providers: [
    UpsAuthService,
    UpsRateService,
    {
      provide: HTTP_CLIENT,
      useClass: AxiosHttpClientService,
    },
    {
      provide: TIME_PROVIDER,
      useClass: SystemTimeProvider,
    },
    {
      provide: CARRIER_OPERATION_HANDLERS,
      inject: [UpsRateService],
      useFactory: (upsRateService: UpsRateService) => {
        return [upsRateService];
      },
    },
    {
      provide: CarrierRegistryService,
      inject: [CARRIER_OPERATION_HANDLERS],
      useFactory: (handlers: CarrierOperationHandler<unknown, unknown>[]) => {
        const registry = new CarrierRegistryService();
        handlers.forEach((handler) => registry.register(handler));
        return registry;
      },
    },
  ],
  exports: [CarrierRegistryService],
})
export class CarrierModule {}

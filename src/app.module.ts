import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ShippingModule } from './modules/shipping/shipping.module';
import { validateEnv } from './config/env.validation';
import { ConfigFacadeModule } from './config/config.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    ConfigFacadeModule,
    ShippingModule,
  ],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import { RateShoppingService } from '../../application/shipping/rate-shopping.service';
import { CarrierModule } from '../../infrastructure/carrier/carrier.module';
import { ShippingController } from '../../presentation/http/shipping.controller';

@Module({
  imports: [CarrierModule],
  controllers: [ShippingController],
  providers: [RateShoppingService],
  exports: [RateShoppingService],
})
export class ShippingModule {}

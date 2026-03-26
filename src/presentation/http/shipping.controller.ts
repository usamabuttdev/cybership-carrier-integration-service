import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { RateShoppingService } from '../../application/shipping/rate-shopping.service';
import type { RateQuote } from '../../domain/shipping/shipping.types';

@Controller('shipping')
export class ShippingController {
  constructor(private readonly rateShoppingService: RateShoppingService) {}

  @Post('rates')
  @HttpCode(200)
  async rateShop(@Body() body: unknown): Promise<{ quotes: RateQuote[] }> {
    const quotes = await this.rateShoppingService.getRates(body);
    return { quotes };
  }
}

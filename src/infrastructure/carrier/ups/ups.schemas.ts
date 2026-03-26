import { z } from 'zod';

export const upsOAuthTokenResponseSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.string().min(1),
  expires_in: z.coerce.number().int().positive(),
});

const upsRatedShipmentSchema = z.object({
  Service: z.object({
    Code: z.string().min(1),
    Description: z.string().optional(),
  }),
  TotalCharges: z.object({
    CurrencyCode: z.string().length(3),
    MonetaryValue: z.string().min(1),
  }),
  NegotiatedRateCharges: z
    .object({
      TotalCharge: z.object({
        CurrencyCode: z.string().length(3),
        MonetaryValue: z.string().min(1),
      }),
    })
    .optional(),
});

export const upsRateResponseSchema = z.object({
  RateResponse: z.object({
    RatedShipment: z.union([
      upsRatedShipmentSchema,
      z.array(upsRatedShipmentSchema).min(1),
    ]),
  }),
});

export type UpsRateResponse = z.infer<typeof upsRateResponseSchema>;

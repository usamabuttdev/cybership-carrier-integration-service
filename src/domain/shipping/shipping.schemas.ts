import { z } from 'zod';

export const carrierCodeSchema = z.enum(['ups', 'fedex', 'usps', 'dhl']);

export const addressSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  addressLine1: z.string().trim().min(1).max(100),
  addressLine2: z.string().trim().min(1).max(100).optional(),
  city: z.string().trim().min(1).max(100),
  stateProvinceCode: z.string().trim().min(1).max(10).optional(),
  postalCode: z.string().trim().min(1).max(20),
  countryCode: z.string().trim().length(2),
});

export const parcelSchema = z.object({
  packagingType: z.enum(['02', '03']).optional(),
  dimensions: z.object({
    length: z.number().positive(),
    width: z.number().positive(),
    height: z.number().positive(),
    unit: z.enum(['IN', 'CM']),
  }),
  weight: z.object({
    value: z.number().positive(),
    unit: z.enum(['LBS', 'KGS']),
  }),
});

export const rateRequestSchema = z.object({
  carrier: carrierCodeSchema,
  shipper: addressSchema,
  recipient: addressSchema,
  packages: z.array(parcelSchema).min(1),
  serviceCode: z.string().trim().min(1).max(10).optional(),
});

export const moneySchema = z.object({
  amount: z.string().trim().min(1),
  currency: z.string().trim().length(3),
});

export const rateQuoteSchema = z.object({
  carrier: carrierCodeSchema,
  serviceCode: z.string().trim().min(1),
  serviceName: z.string().trim().min(1),
  totalCharge: moneySchema,
  negotiatedCharge: moneySchema.optional(),
});

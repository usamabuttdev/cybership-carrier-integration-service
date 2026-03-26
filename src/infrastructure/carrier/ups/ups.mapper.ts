import type { RateQuote, RateRequest } from '../../../domain/shipping/shipping.types';
import type { UpsRateResponse } from './ups.schemas';

const SERVICE_NAME_BY_CODE: Record<string, string> = {
  '01': 'UPS Next Day Air',
  '02': 'UPS 2nd Day Air',
  '03': 'UPS Ground',
  '12': 'UPS 3 Day Select',
};

export function mapRateRequestToUpsPayload(request: RateRequest): Record<string, unknown> {
  return {
    RateRequest: {
      Request: {
        RequestOption: request.serviceCode ? 'Rate' : 'Shop',
      },
      Shipment: {
        Shipper: {
          Name: request.shipper.name ?? 'Shipper',
          Address: {
            AddressLine: [request.shipper.addressLine1, request.shipper.addressLine2].filter(
              Boolean,
            ),
            City: request.shipper.city,
            StateProvinceCode: request.shipper.stateProvinceCode,
            PostalCode: request.shipper.postalCode,
            CountryCode: request.shipper.countryCode,
          },
        },
        ShipTo: {
          Name: request.recipient.name ?? 'Recipient',
          Address: {
            AddressLine: [
              request.recipient.addressLine1,
              request.recipient.addressLine2,
            ].filter(Boolean),
            City: request.recipient.city,
            StateProvinceCode: request.recipient.stateProvinceCode,
            PostalCode: request.recipient.postalCode,
            CountryCode: request.recipient.countryCode,
          },
        },
        Service: request.serviceCode
          ? {
              Code: request.serviceCode,
            }
          : undefined,
        Package: request.packages.map((pkg) => ({
          PackagingType: { Code: pkg.packagingType ?? '02' },
          Dimensions: {
            UnitOfMeasurement: { Code: pkg.dimensions.unit },
            Length: pkg.dimensions.length.toString(),
            Width: pkg.dimensions.width.toString(),
            Height: pkg.dimensions.height.toString(),
          },
          PackageWeight: {
            UnitOfMeasurement: { Code: pkg.weight.unit },
            Weight: pkg.weight.value.toString(),
          },
        })),
      },
    },
  };
}

export function mapUpsResponseToRateQuotes(response: UpsRateResponse): RateQuote[] {
  const ratedShipments = Array.isArray(response.RateResponse.RatedShipment)
    ? response.RateResponse.RatedShipment
    : [response.RateResponse.RatedShipment];

  return ratedShipments.map((shipment) => ({
    carrier: 'ups',
    serviceCode: shipment.Service.Code,
    serviceName:
      shipment.Service.Description ??
      SERVICE_NAME_BY_CODE[shipment.Service.Code] ??
      `UPS Service ${shipment.Service.Code}`,
    totalCharge: {
      amount: shipment.TotalCharges.MonetaryValue,
      currency: shipment.TotalCharges.CurrencyCode,
    },
    negotiatedCharge: shipment.NegotiatedRateCharges
      ? {
          amount: shipment.NegotiatedRateCharges.TotalCharge.MonetaryValue,
          currency: shipment.NegotiatedRateCharges.TotalCharge.CurrencyCode,
        }
      : undefined,
  }));
}

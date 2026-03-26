export type CarrierCode = 'ups' | 'fedex' | 'usps' | 'dhl';

export interface Address {
  name?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  stateProvinceCode?: string;
  postalCode: string;
  countryCode: string;
}

export interface Parcel {
  packagingType?: '02' | '03';
  dimensions: {
    length: number;
    width: number;
    height: number;
    unit: 'IN' | 'CM';
  };
  weight: {
    value: number;
    unit: 'LBS' | 'KGS';
  };
}

export interface RateRequest {
  carrier: CarrierCode;
  shipper: Address;
  recipient: Address;
  packages: Parcel[];
  serviceCode?: string;
}

export interface Money {
  amount: string;
  currency: string;
}

export interface RateQuote {
  carrier: CarrierCode;
  serviceCode: string;
  serviceName: string;
  totalCharge: Money;
  negotiatedCharge?: Money;
}

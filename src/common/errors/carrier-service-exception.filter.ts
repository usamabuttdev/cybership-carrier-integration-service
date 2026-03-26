import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { CarrierServiceError } from './carrier-service.error';

@Catch(CarrierServiceError)
export class CarrierServiceExceptionFilter implements ExceptionFilter {
  catch(exception: CarrierServiceError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse();
    const statusCode = this.resolveStatusCode(exception);

    response.status(statusCode).json({
      error: {
        code: exception.code,
        message: exception.message,
        details: exception.details,
      },
    });
  }

  private resolveStatusCode(exception: CarrierServiceError): number {
    if (exception.details.statusCode) {
      return exception.details.statusCode;
    }

    switch (exception.code) {
      case 'INPUT_VALIDATION_FAILED':
        return 400;
      case 'AUTH_FAILED':
      case 'AUTH_RESPONSE_INVALID':
        return 401;
      case 'RATE_LIMITED':
        return 429;
      case 'CARRIER_BAD_REQUEST':
        return 400;
      case 'CARRIER_UNAVAILABLE':
      case 'NETWORK_TIMEOUT':
      case 'NETWORK_ERROR':
        return 503;
      case 'UNSUPPORTED_CARRIER':
        return 422;
      case 'RESPONSE_VALIDATION_FAILED':
      default:
        return 502;
    }
  }
}

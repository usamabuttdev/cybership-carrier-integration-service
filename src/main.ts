import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { CarrierServiceExceptionFilter } from './common/errors/carrier-service-exception.filter';
import { AppConfigService } from './config/app-config.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });
  const appConfigService = app.get(AppConfigService);
  app.useLogger(appConfigService.getLogLevels());
  app.useGlobalFilters(new CarrierServiceExceptionFilter());
  const port = appConfigService.getPort();

  await app.listen(port);

  console.log(`🚀 App running on port ${port}`);
}
bootstrap();

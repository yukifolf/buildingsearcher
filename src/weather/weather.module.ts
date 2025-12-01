import { Module } from '@nestjs/common';
import { WeatherstackClient } from './weatherstack.client';

@Module({
  providers: [WeatherstackClient],
  exports: [WeatherstackClient],
})
export class WeatherModule {}

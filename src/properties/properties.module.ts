import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PropertyEntity } from './property.entity';
import { PropertiesRepository } from './properties.repository';
import { PropertiesResolver } from './properties.resolver';
import { PropertiesService } from './properties.service';
import { WeatherModule } from '../weather/weather.module';

@Module({
  imports: [TypeOrmModule.forFeature([PropertyEntity]), WeatherModule],
  providers: [PropertiesResolver, PropertiesService, PropertiesRepository],
  exports: [PropertiesService],
})
export class PropertiesModule {}

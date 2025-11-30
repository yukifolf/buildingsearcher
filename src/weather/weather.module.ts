import { Module } from '@nestjs/common';
import { createClient } from 'redis';
import {
  REDIS_WEATHER_CLIENT,
  WeatherCacheService,
} from './weather-cache.service';
import { WeatherstackClient } from './weatherstack.client';

@Module({
  providers: [
    WeatherCacheService,
    WeatherstackClient,
    {
      provide: REDIS_WEATHER_CLIENT,
      useFactory: async () => {
        const url = process.env.REDIS_URL ?? 'redis://localhost:6379';
        const client = createClient({ url });
        client.on('error', (err) => {
          console.error('Redis connection error', err);
        });
        try {
          await client.connect();
          return client;
        } catch (error) {
          console.warn(
            `Redis unavailable at ${url}, continuing without cache: ${(error as Error).message}`,
          );
          return undefined;
        }
      },
    },
  ],
  exports: [WeatherstackClient, WeatherCacheService],
})
export class WeatherModule {}

import { Inject, Injectable, Optional } from '@nestjs/common';
import { randomUUID } from 'crypto';
import type { RedisClientType } from 'redis';
import { WeatherstackSuccessResponse } from './weatherstack.client';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger } from 'winston';

export const REDIS_WEATHER_CLIENT = 'REDIS_WEATHER_CLIENT';
const ONE_MINUTE = 60 * 1000;
const TEN_MINUTES = 10 * ONE_MINUTE;

@Injectable()
export class WeatherCacheService {
  constructor(
    @Inject(WINSTON_MODULE_PROVIDER) private readonly logger: Logger,
    @Optional()
    @Inject(REDIS_WEATHER_CLIENT)
    private readonly client?: RedisClientType,
  ) {}

  async getCachedWeather(
    query: string,
  ): Promise<WeatherstackSuccessResponse | undefined> {
    if (!this.client) {
      return undefined;
    }

    try {
      const normalizedKey = this.normalize(query);
      const coords = await this.getCachedCoords(normalizedKey);
      if (!coords) {
        return undefined;
      }

      const candidates = await this.client.geoSearch(
        'weather:geo',
        { longitude: coords.lon, latitude: coords.lat },
        { radius: 1, unit: 'km' },
      );

      for (const id of candidates) {
        const hash = await this.client.hGetAll(`weather:data:${id}`);
        if (!hash || Object.keys(hash).length === 0) {
          continue;
        }

        const timestamp = Number(hash.timestamp);
        if (!timestamp || Date.now() - timestamp > TEN_MINUTES) {
          continue;
        }

        const storedLat = Number(hash.lat);
        const storedLon = Number(hash.lon);
        const distance = this.haversine(
          coords.lat,
          coords.lon,
          storedLat,
          storedLon,
        );
        if (distance > 1) {
          continue;
        }

        return JSON.parse(hash.payload) as WeatherstackSuccessResponse;
      }

      return undefined;
    } catch (error) {
      this.logger.warn(
        `Redis weather cache lookup failed, falling back to API: ${(error as Error).message}`,
      );
      return undefined;
    }
  }

  async saveWeather(
    query: string,
    lat: number,
    lon: number,
    payload: WeatherstackSuccessResponse,
  ): Promise<void> {
    if (!this.client) {
      return;
    }

    const normalizedKey = this.normalize(query);
    const id = randomUUID();
    try {
      await this.client.geoAdd('weather:geo', {
        longitude: lon,
        latitude: lat,
        member: id,
      });

      await this.client.hSet(`weather:data:${id}`, {
        lat: String(lat),
        lon: String(lon),
        payload: JSON.stringify(payload),
        timestamp: String(Date.now()),
      });
      await this.client.expire(`weather:data:${id}`, TEN_MINUTES / 1000);

      await this.client.hSet(`weather:addr:${normalizedKey}`, {
        lat: String(lat),
        lon: String(lon),
      });
      await this.client.expire(`weather:addr:${normalizedKey}`, 24 * 60 * 60);
    } catch (error) {
      this.logger.warn(
        `Redis weather cache save failed, continuing without cache: ${(error as Error).message}`,
      );
    }
  }

  private normalize(query: string): string {
    return query.trim().toLowerCase();
  }

  private async getCachedCoords(
    normalizedKey: string,
  ): Promise<{ lat: number; lon: number } | undefined> {
    if (!this.client) {
      return undefined;
    }

    const hash = await this.client.hGetAll(`weather:addr:${normalizedKey}`);
    if (!hash || Object.keys(hash).length === 0) {
      return undefined;
    }

    const lat = Number(hash.lat);
    const lon = Number(hash.lon);
    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      return undefined;
    }

    return { lat, lon };
  }

  private haversine(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const toRad = (value: number) => (value * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}

import { Injectable } from '@nestjs/common';
import { WeatherCacheService } from './weather-cache.service';

type WeatherstackErrorResponse = {
  success: false;
  error: {
    info?: string;
  };
};

export type WeatherstackSuccessResponse = {
  location: {
    name: string;
    country: string;
    region: string;
    lat: number | string;
    lon: number | string;
    timezone_id: string;
    localtime: string;
    localtime_epoch: number;
    utc_offset: string;
  };
  current: {
    observation_time?: string;
    temperature?: number;
    weather_code?: number;
    weather_descriptions?: string[];
    weather_icons?: string[];
    wind_speed?: number;
    wind_degree?: number;
    wind_dir?: string;
    pressure?: number;
    precip?: number;
    humidity?: number;
    cloudcover?: number;
    feelslike?: number;
    uv_index?: number;
    visibility?: number;
    is_day?: string;
  };
};

@Injectable()
export class WeatherstackClient {
  constructor(private readonly cache: WeatherCacheService) {}

  async fetchCurrentWeather(
    query: string,
  ): Promise<WeatherstackSuccessResponse> {
    const cached = await this.cache.getCachedWeather(query);
    if (cached) {
      return cached;
    }

    const accessKey = process.env.WEATHERSTACK_ACCESS_KEY;

    if (!accessKey) {
      throw new Error(
        'WEATHERSTACK_ACCESS_KEY env variable is required to fetch weather data.',
      );
    }

    const url = new URL('https://api.weatherstack.com/current');
    url.searchParams.set('access_key', accessKey);
    url.searchParams.set('query', query);
    url.searchParams.set('units', 'f');

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `Weatherstack API responded with status ${response.status}`,
      );
    }

    const payload = (await response.json()) as
      | WeatherstackSuccessResponse
      | WeatherstackErrorResponse;

    if ('success' in payload && payload.success === false) {
      throw new Error(
        payload.error?.info ?? 'Weatherstack API returned an error',
      );
    }

    const successPayload = payload as WeatherstackSuccessResponse;
    const lat = Number(successPayload.location.lat);
    const lon = Number(successPayload.location.lon);
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
      await this.cache.saveWeather(query, lat, lon, successPayload);
    }

    return successPayload;
  }
}

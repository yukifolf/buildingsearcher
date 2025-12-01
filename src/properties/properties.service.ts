import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { CreatePropertyInput } from './dto/create-property.input';
import { PropertyFilterInput } from './dto/property-filter.input';
import { Property, SortOrder, WeatherCurrent } from './property.model';
import { PropertiesRepository } from './properties.repository';
import {
  WeatherstackClient,
  WeatherstackSuccessResponse,
} from '../weather/weatherstack.client';
import { Logger } from 'winston';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';

@Injectable()
export class PropertiesService {
  constructor(
    @Inject(WINSTON_MODULE_PROVIDER) private readonly logger: Logger,
    private readonly repository: PropertiesRepository,
    private readonly weatherstackClient: WeatherstackClient,
  ) {}

  async createProperty(input: CreatePropertyInput): Promise<Property> {
    const sanitizedInput = this.sanitizeInput(input);
    const query = `${sanitizedInput.street}, ${sanitizedInput.city}, ${sanitizedInput.state} ${sanitizedInput.zipCode}`;
    const weather = await this.weatherstackClient.fetchCurrentWeather(query);

    const latitude = Number.parseFloat(String(weather.location.lat));
    const longitude = Number.parseFloat(String(weather.location.lon));

    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      throw new Error(
        'Weatherstack did not return valid coordinates for the provided address.',
      );
    }

    const property: Property = {
      id: randomUUID(),
      ...sanitizedInput,
      lat: latitude,
      long: longitude,
      createdAt: new Date(),
      weatherData: {
        current: this.mapWeather(weather.current),
      },
    };

    return this.repository.save(property);
  }

  async getProperties(
    filter?: PropertyFilterInput,
    sortOrder: SortOrder = SortOrder.DESC,
  ): Promise<Property[]> {
    const properties = await this.repository.findAll();
    const filtered = this.applyFilter(properties, filter);

    const sorted = filtered.sort((first, second) => {
      const diff = first.createdAt.getTime() - second.createdAt.getTime();
      return sortOrder === SortOrder.ASC ? diff : -diff;
    });

    return Promise.all(
      sorted.map((property) => this.enrichWithLiveWeather(property)),
    );
  }

  async getProperty(id: string): Promise<Property> {
    const property = await this.repository.findById(id);
    if (!property) {
      throw new NotFoundException(`Property ${id} not found.`);
    }
    return this.enrichWithLiveWeather(property);
  }

  async deleteProperty(id: string): Promise<boolean> {
    const removed = await this.repository.delete(id);
    if (!removed) {
      throw new NotFoundException(`Property ${id} not found.`);
    }

    return removed;
  }

  private sanitizeInput(input: CreatePropertyInput): CreatePropertyInput {
    return {
      city: input.city.trim(),
      street: input.street.trim(),
      state: input.state.trim().toUpperCase(),
      zipCode: input.zipCode.trim(),
    };
  }

  private applyFilter(
    properties: Property[],
    filter?: PropertyFilterInput,
  ): Property[] {
    if (!filter) {
      return properties;
    }

    const city = filter.city?.toLowerCase();
    const state = filter.state?.toLowerCase();
    const zipCode = filter.zipCode?.trim();

    return properties.filter((property) => {
      if (city && property.city.toLowerCase() !== city) {
        return false;
      }

      if (state && property.state.toLowerCase() !== state) {
        return false;
      }

      if (zipCode && property.zipCode !== zipCode) {
        return false;
      }

      return true;
    });
  }

  private mapWeather(
    weather: WeatherstackSuccessResponse['current'],
  ): WeatherCurrent {
    if (!weather) {
      throw new Error('Weatherstack did not return current weather details.');
    }

    return {
      observationTime: weather.observation_time,
      temperature: weather.temperature,
      weatherCode: weather.weather_code,
      weatherDescriptions: weather.weather_descriptions,
      weatherIcons: weather.weather_icons,
      windSpeed: weather.wind_speed,
      windDegree: weather.wind_degree,
      windDir: weather.wind_dir,
      pressure: weather.pressure,
      precip: weather.precip,
      humidity: weather.humidity,
      cloudcover: weather.cloudcover,
      feelslike: weather.feelslike,
      uvIndex: weather.uv_index,
      visibility: weather.visibility,
      isDay: weather.is_day,
    };
  }

  private buildQuery(property: Property): string {
    return `${property.street}, ${property.city}, ${property.state} ${property.zipCode}`;
  }

  private async enrichWithLiveWeather(property: Property): Promise<Property> {
    try {
      const weather = await this.weatherstackClient.fetchCurrentWeather(
        this.buildQuery(property),
      );

      const lat = Number.parseFloat(String(weather.location.lat));
      const lon = Number.parseFloat(String(weather.location.lon));
      const mappedWeather = this.mapWeather(weather.current);

      return {
        ...property,
        lat: Number.isNaN(lat) ? property.lat : lat,
        long: Number.isNaN(lon) ? property.long : lon,
        weatherData: { current: mappedWeather },
      };
    } catch (error) {
      this.logger.warn(
        `Failed to refresh weather for property ${property.id}: ${(error as Error).message}`,
      );
      return property;
    }
  }
}

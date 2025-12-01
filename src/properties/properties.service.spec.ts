/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/require-await */
import { NotFoundException, LoggerService } from '@nestjs/common';
import { CreatePropertyInput } from './dto/create-property.input';
import { Property, SortOrder } from './property.model';
import { PropertiesService } from './properties.service';
import { PropertiesRepository } from './properties.repository';
import {
  WeatherstackClient,
  WeatherstackSuccessResponse,
} from '../weather/weatherstack.client';

class InMemoryRepository {
  data: Property[] = [];

  async findAll(): Promise<Property[]> {
    return [...this.data];
  }

  async findById(id: string): Promise<Property | undefined> {
    return this.data.find((item) => item.id === id);
  }

  async save(property: Property): Promise<Property> {
    this.data.push(property);
    return property;
  }

  async delete(id: string): Promise<boolean> {
    const before = this.data.length;
    this.data = this.data.filter((item) => item.id !== id);
    return this.data.length !== before;
  }
}

describe('PropertiesService', () => {
  let repository: InMemoryRepository;
  let weatherstack: WeatherstackClient;
  let service: PropertiesService;

  const weatherStub: WeatherstackSuccessResponse = {
    location: {
      name: 'Fountain Hills',
      country: 'United States',
      region: 'Arizona',
      lat: '33.6',
      lon: '-111.7',
      timezone_id: 'America/Phoenix',
      localtime: '2025-01-01 10:00',
      localtime_epoch: 0,
      utc_offset: '-7',
    },
    current: {
      observation_time: '10:00 AM',
      temperature: 77,
      weather_code: 113,
      weather_descriptions: ['Sunny'],
      weather_icons: ['https://example.com/icon.png'],
      wind_speed: 5,
      wind_degree: 30,
      wind_dir: 'NW',
      pressure: 1012,
      precip: 0,
      humidity: 20,
      cloudcover: 0,
      feelslike: 78,
      uv_index: 5,
      visibility: 10,
      is_day: 'yes',
    },
  };

  beforeEach(() => {
    repository = new InMemoryRepository();
    weatherstack = {
      fetchCurrentWeather: jest.fn().mockResolvedValue(weatherStub),
    } as unknown as WeatherstackClient;
    const mockLogger: LoggerService = {
      log: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
      verbose: jest.fn(),
    };
    service = new PropertiesService(
      mockLogger as any,
      repository as unknown as PropertiesRepository,
      weatherstack,
    );
  });

  it('creates property with weather data and normalized state', async () => {
    const input: CreatePropertyInput = {
      city: 'Fountain Hills',
      street: '15528 E Golden Eagle Blvd',
      state: 'az',
      zipCode: '85268',
    };

    const created = await service.createProperty(input);
    expect(created.id).toBeDefined();
    expect(created.state).toBe('AZ');
    expect(created.lat).toBeCloseTo(33.6);
    expect(created.long).toBeCloseTo(-111.7);
    expect(created.weatherData.current.temperature).toBe(
      weatherStub.current.temperature,
    );
  });

  it('filters and sorts properties', async () => {
    const phoenix: Property = {
      id: '1',
      city: 'Phoenix',
      street: '123 Main',
      state: 'AZ',
      zipCode: '85001',
      lat: 1,
      long: 1,
      createdAt: new Date('2023-01-01'),
      weatherData: { current: {} },
    };

    const tucson: Property = {
      id: '2',
      city: 'Tucson',
      street: '456 Elm',
      state: 'AZ',
      zipCode: '85701',
      lat: 2,
      long: 2,
      createdAt: new Date('2024-01-01'),
      weatherData: { current: {} },
    };

    repository.data = [phoenix, tucson];

    const asc = await service.getProperties(undefined, SortOrder.ASC);
    expect(asc[0].id).toBe('1');
    expect(
      (weatherstack.fetchCurrentWeather as jest.Mock).mock.calls.length,
    ).toBeGreaterThanOrEqual(2);
    expect(asc[0].weatherData.current).toBeDefined();

    const filtered = await service.getProperties(
      { city: 'Tucson' },
      SortOrder.DESC,
    );
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('2');
    expect(filtered[0].weatherData.current.temperature).toBe(
      weatherStub.current.temperature,
    );
  });

  it('deletes property or throws when missing', async () => {
    const sample: Property = {
      id: 'abc',
      city: 'Mesa',
      street: '789 Pine',
      state: 'AZ',
      zipCode: '85201',
      lat: 1,
      long: 1,
      createdAt: new Date(),
      weatherData: { current: {} },
    };
    repository.data = [sample];

    await expect(service.deleteProperty('abc')).resolves.toBe(true);
    await expect(service.deleteProperty('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

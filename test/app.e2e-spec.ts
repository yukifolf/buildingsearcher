/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { REDIS_WEATHER_CLIENT } from './../src/weather/weather-cache.service';
import {
  WeatherstackClient,
  WeatherstackSuccessResponse,
} from './../src/weather/weatherstack.client';

process.env.NODE_ENV = 'test';

describe('App (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const weatherStub: WeatherstackSuccessResponse = {
      location: {
        name: 'Test City',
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

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(WeatherstackClient)
      .useValue({
        fetchCurrentWeather: jest.fn().mockResolvedValue(weatherStub),
      })
      .overrideProvider(REDIS_WEATHER_CLIENT)
      .useValue(undefined)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('/ (GET)', async () => {
    const response = await request(app.getHttpServer()).get('/');
    expect(response.status).toBe(200);
    expect(response.text).toBe('Hello World!');
  });

  it('creates and reads properties through GraphQL', async () => {
    const createMutation = `
      mutation CreateProperty {
        createProperty(
          input: { city: "Fountain Hills", street: "15528 E Golden Eagle Blvd", state: "az", zipCode: "85268" }
        ) {
          id
          city
          state
          zipCode
          lat
          long
          weatherData {
            current {
              temperature
              weatherDescriptions
            }
          }
        }
      }
    `;

    const mutationResponse = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: createMutation });

    expect(mutationResponse.status).toBe(200);
    const created = mutationResponse.body?.data?.createProperty;
    expect(created).toBeDefined();
    expect(created.state).toBe('AZ');
    expect(created.zipCode).toBe('85268');

    const query = `
      query GetProperties($id: ID!) {
        properties(filter: { city: "Fountain Hills" }, sortOrder: DESC) {
          id
          city
        }
        property(id: $id) {
          id
          city
          state
        }
      }
    `;

    const queryResponse = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query, variables: { id: created.id } });

    expect(queryResponse.status).toBe(200);
    expect(queryResponse.body?.data?.properties?.length).toBe(1);
    expect(queryResponse.body?.data?.property?.id).toBe(created.id);
  });
});

import { Module } from '@nestjs/common';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { GraphQLModule } from '@nestjs/graphql';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PropertyEntity } from './properties/property.entity';
import { PropertiesModule } from './properties/properties.module';
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';

@Module({
  imports: [
    WinstonModule.forRoot({
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.printf(
              (info: { timestamp: string; level: string; message: string }) => {
                return `${info.timestamp} [${info.level}]: ${info.message}`;
              },
            ),
          ),
        }),
      ],
    }),
    TypeOrmModule.forRootAsync({
      useFactory: () => {
        const isTest = process.env.NODE_ENV === 'test';
        if (isTest) {
          return {
            type: 'sqlite',
            database: ':memory:',
            autoLoadEntities: true,
            synchronize: true,
          };
        }

        return {
          type: 'mysql',
          host: process.env.DATABASE_HOST ?? 'localhost',
          port: Number(process.env.DATABASE_PORT ?? 3306),
          username: process.env.DATABASE_USER ?? 'root',
          password: process.env.DATABASE_PASSWORD ?? 'password',
          database: process.env.DATABASE_NAME ?? 'properties',
          entities: [PropertyEntity],
          autoLoadEntities: true,
          synchronize: true,
        };
      },
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      sortSchema: true,
      playground: true,
    }),
    PropertiesModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}

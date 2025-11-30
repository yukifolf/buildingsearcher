import {
  Field,
  Float,
  ID,
  ObjectType,
  GraphQLISODateTime,
  registerEnumType,
} from '@nestjs/graphql';

export enum SortOrder {
  ASC = 'ASC',
  DESC = 'DESC',
}

registerEnumType(SortOrder, { name: 'SortOrder' });

@ObjectType()
export class WeatherCurrent {
  @Field({ nullable: true })
  observationTime?: string;

  @Field(() => Float, { nullable: true })
  temperature?: number;

  @Field(() => Float, { nullable: true })
  weatherCode?: number;

  @Field(() => [String], { nullable: 'itemsAndList' })
  weatherDescriptions?: string[];

  @Field(() => [String], { nullable: 'itemsAndList' })
  weatherIcons?: string[];

  @Field(() => Float, { nullable: true })
  windSpeed?: number;

  @Field(() => Float, { nullable: true })
  windDegree?: number;

  @Field({ nullable: true })
  windDir?: string;

  @Field(() => Float, { nullable: true })
  pressure?: number;

  @Field(() => Float, { nullable: true })
  precip?: number;

  @Field(() => Float, { nullable: true })
  humidity?: number;

  @Field(() => Float, { nullable: true })
  cloudcover?: number;

  @Field(() => Float, { nullable: true })
  feelslike?: number;

  @Field(() => Float, { nullable: true })
  uvIndex?: number;

  @Field(() => Float, { nullable: true })
  visibility?: number;

  @Field({ nullable: true })
  isDay?: string;
}

@ObjectType()
export class WeatherData {
  @Field(() => WeatherCurrent)
  current!: WeatherCurrent;
}

@ObjectType()
export class Property {
  @Field(() => ID)
  id!: string;

  @Field()
  city!: string;

  @Field()
  street!: string;

  @Field()
  state!: string;

  @Field()
  zipCode!: string;

  @Field(() => Float)
  lat!: number;

  @Field(() => Float)
  long!: number;

  @Field(() => GraphQLISODateTime)
  createdAt!: Date;

  @Field(() => WeatherData)
  weatherData!: WeatherData;
}

export type PropertyRecord = Property;

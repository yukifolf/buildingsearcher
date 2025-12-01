import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PropertyEntity } from './property.entity';
import { Property } from './property.model';

@Injectable()
export class PropertiesRepository {
  constructor(
    @InjectRepository(PropertyEntity)
    private readonly repository: Repository<PropertyEntity>,
  ) {}

  async findAll(): Promise<Property[]> {
    const entities = await this.repository.find();
    return entities.map((entity) => this.toDomain(entity));
  }

  async findById(id: string): Promise<Property | undefined> {
    const entity = await this.repository.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : undefined;
  }

  async save(property: Property): Promise<Property> {
    const entity = this.repository.create({
      ...property,
      // Persist weather data JSON payload; cast to match entity column typing.
      weatherData: property.weatherData as unknown as Record<string, unknown>,
    });
    const saved = await this.repository.save(entity);
    const domain = this.toDomain(saved);
    return { ...domain, weatherData: property.weatherData };
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return Boolean(result.affected && result.affected > 0);
  }

  private toDomain(entity: PropertyEntity): Property {
    return {
      id: entity.id,
      city: entity.city,
      street: entity.street,
      state: entity.state,
      zipCode: entity.zipCode,
      lat: entity.lat,
      long: entity.long,
      createdAt: entity.createdAt,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      weatherData: entity.weatherData as any,
    };
  }
}

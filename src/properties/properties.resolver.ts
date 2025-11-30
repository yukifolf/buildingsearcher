import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CreatePropertyInput } from './dto/create-property.input';
import { PropertyFilterInput } from './dto/property-filter.input';
import { PropertiesService } from './properties.service';
import { Property, SortOrder } from './property.model';

@Resolver(() => Property)
export class PropertiesResolver {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Query(() => [Property])
  properties(
    @Args('filter', { nullable: true }) filter?: PropertyFilterInput,
    @Args('sortOrder', {
      type: () => SortOrder,
      nullable: true,
      defaultValue: SortOrder.DESC,
    })
    sortOrder?: SortOrder,
  ): Promise<Property[]> {
    return this.propertiesService.getProperties(
      filter,
      sortOrder ?? SortOrder.DESC,
    );
  }

  @Query(() => Property)
  property(@Args('id', { type: () => ID }) id: string): Promise<Property> {
    return this.propertiesService.getProperty(id);
  }

  @Mutation(() => Property)
  createProperty(@Args('input') input: CreatePropertyInput): Promise<Property> {
    return this.propertiesService.createProperty(input);
  }

  @Mutation(() => Boolean)
  deleteProperty(@Args('id', { type: () => ID }) id: string): Promise<boolean> {
    return this.propertiesService.deleteProperty(id);
  }
}

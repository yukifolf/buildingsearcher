import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class PropertyFilterInput {
  @Field({ nullable: true })
  city?: string;

  @Field({ nullable: true })
  zipCode?: string;

  @Field({ nullable: true })
  state?: string;
}

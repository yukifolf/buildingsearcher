import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity({ name: 'properties' })
export class PropertyEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  city!: string;

  @Column()
  street!: string;

  @Column({ length: 2 })
  state!: string;

  @Column({ length: 10 })
  zipCode!: string;

  @Column({ type: 'double' })
  lat!: number;

  @Column({ type: 'double' })
  long!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @Column({ type: 'json' })
  weatherData!: Record<string, unknown>;
}

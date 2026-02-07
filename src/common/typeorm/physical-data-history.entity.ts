import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from 'src/base/entity/base.entity';
import { MemberEntity } from './member.entity';
import { TenantEntity } from './tenant.entity';

@Entity({ name: 'physical_data_history' })
@Index(['memberId', 'createdAt']) // Performanslı tarihsel sorgular için
export class PhysicalDataHistoryEntity extends BaseEntity {
  @ManyToOne(() => MemberEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id' })
  member: MemberEntity;

  @Column({ name: 'member_id', type: 'uuid' })
  memberId: string;

  @ManyToOne(() => TenantEntity)
  @JoinColumn({ name: 'tenant_id' })
  tenant: TenantEntity;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenantId: string;

  // Ölçüm Verileri
  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  weightKg: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  heightCm: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  bodyFatPercentage: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  muscleMassKg: number;

  // Notlar (Örn: "Sabah aç karnına ölçüldü")
  @Column({ type: 'text', nullable: true })
  note: string;
}

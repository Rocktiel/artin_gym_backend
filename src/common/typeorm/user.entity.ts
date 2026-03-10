import { Column, Entity, ManyToOne, JoinColumn, Index } from 'typeorm';
import { UserTypes } from '../enums/UserTypes.enums';
import { TenantEntity } from './tenant.entity';
import { BaseEntity } from 'src/base/entity/base.entity';

@Entity({ name: 'users' })
@Index(['username'], { unique: true })
export class UserEntity extends BaseEntity {
  // Kullanıcının username.Tüm sistemde unique olmalı.
  @Column({ type: 'varchar', length: 150, unique: true })
  username: string;

  // Hash'lenmiş parola (bcrypt ile).
  @Column({ name: 'password', type: 'varchar', length: 255 })
  password: string;

  // Kullanıcının bağlı olduğu tenant(salon).
  @ManyToOne(() => TenantEntity, (tenant) => tenant.users, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'tenant_id' })
  tenant: TenantEntity;

  @Column({ name: 'tenant_id', type: 'uuid', nullable: true })
  tenantId: string;

  // Hesap aktif mi?
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  // En son giriş zamanı.Sisteme giriş.
  @Column({ name: 'last_login_at', type: 'timestamp', nullable: true })
  lastLoginAt?: Date;

  // Kullanıcı rolü — enum olarak tutulur.
  @Column({
    type: 'enum',
    enum: UserTypes,
    default: UserTypes.MEMBER,
  })
  role: UserTypes;

  @Column({ name: 'phone_number', type: 'varchar', length: 20 })
  phoneNumber?: string;

  // İlk girişi mi?
  @Column({ name: 'is_first_login', type: 'boolean', default: true })
  isFirstLogin: boolean;

  // Hash'lenmiş refresh token
  @Column({
    type: 'varchar',
    nullable: true,
  })
  hashedRefreshToken: string | null;
}

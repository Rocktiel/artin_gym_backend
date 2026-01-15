import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'announcements' })
export class AnnouncementEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    tenantId: number;

    @Column()
    title: string;

    @Column()
    audience: string; // 'all' | 'members' | 'trainers'

    @Column('text')
    description: string;

    @CreateDateColumn()
    createdAt: Date;
}


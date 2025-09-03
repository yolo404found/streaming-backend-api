import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './User';
import { Comment } from './Comment';

export enum StreamStatus {
  SCHEDULED = 'scheduled',
  LIVE = 'live',
  ENDED = 'ended',
  CANCELLED = 'cancelled',
}

export enum StreamCategory {
  GAMING = 'gaming',
  MUSIC = 'music',
  SPORTS = 'sports',
  EDUCATION = 'education',
  TALK_SHOW = 'talk_show',
  COOKING = 'cooking',
  ART = 'art',
  TECHNOLOGY = 'technology',
  OTHER = 'other',
}

@Entity('streams')
@Index(['streamKey'], { unique: true })
@Index(['channelName'], { unique: true })
@Index(['status'])
@Index(['category'])
@Index(['streamerId'])
export class Stream {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: StreamStatus,
    default: StreamStatus.SCHEDULED,
  })
  status: StreamStatus;

  @Column({ unique: true })
  streamKey: string;

  @Column({ unique: true })
  channelName: string;

  @Column({ default: 0 })
  viewerCount: number;

  @Column({ default: 0 })
  likeCount: number;

  @Column({ default: 0 })
  commentCount: number;

  @Column({
    type: 'enum',
    enum: StreamCategory,
    default: StreamCategory.OTHER,
  })
  category: StreamCategory;

  @Column({ type: 'jsonb', default: [] })
  tags: string[];

  @Column({ nullable: true })
  thumbnailUrl: string;

  @Column({ nullable: true })
  scheduledStartTime: Date;

  @Column({ nullable: true })
  actualStartTime: Date;

  @Column({ nullable: true })
  endTime: Date;

  @Column({ nullable: true })
  duration: number; // in seconds

  @Column({ type: 'jsonb', default: {} })
  settings: {
    isPublic: boolean;
    allowComments: boolean;
    allowChat: boolean;
    recordStream: boolean;
    quality: '720p' | '1080p' | '4k';
    bitrate: number;
  };

  @Column({ type: 'jsonb', default: {} })
  analytics: {
    totalViews: number;
    peakViewers: number;
    averageViewers: number;
    totalWatchTime: number;
    engagement: {
      likes: number;
      comments: number;
      shares: number;
    };
  };

  @Column({ nullable: true })
  streamerId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, (user) => user.streams, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'streamerId' })
  streamer: User;

  @OneToMany(() => Comment, (comment) => comment.stream)
  comments: Comment[];
}

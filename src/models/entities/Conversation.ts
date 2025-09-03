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
import { Message } from './Message';

@Entity('conversations')
@Index(['user1Id', 'user2Id'], { unique: true })
@Index(['user1Id'])
@Index(['user2Id'])
export class Conversation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  user1Id: string;

  @Column({ nullable: true })
  user2Id: string;

  @Column({ default: false })
  isActive: boolean;

  @Column({ nullable: true })
  lastMessageAt: Date;

  @Column({ type: 'jsonb', default: {} })
  user1Settings: {
    isMuted: boolean;
    isArchived: boolean;
    isBlocked: boolean;
    lastReadAt: Date;
  };

  @Column({ type: 'jsonb', default: {} })
  user2Settings: {
    isMuted: boolean;
    isArchived: boolean;
    isBlocked: boolean;
    lastReadAt: Date;
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User, (user) => user.conversationsAsUser1, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user1Id' })
  user1: User;

  @ManyToOne(() => User, (user) => user.conversationsAsUser2, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user2Id' })
  user2: User;

  @OneToMany(() => Message, (message) => message.conversation)
  messages: Message[];
}

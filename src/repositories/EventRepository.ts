import { Event } from '../domain/Event';

export interface EventRepository {
  create(e: Event): Promise<Event>;
  findById(id: number): Promise<Event | null>;
  listByGroup(groupId: number, limit?: number, offset?: number): Promise<Event[]>;
  update(e: Event): Promise<void>;
  delete(id: number): Promise<void>;
}

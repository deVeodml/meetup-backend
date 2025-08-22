import { Event } from '../domain/Event';
import { EventRepository } from '../repositories/EventRepository';
import { BadRequestError, NotFoundError } from '../utils/errors';
import { toSqlDateTime } from '../utils/datetime';

export class EventService {
  constructor(private repo: EventRepository) {}

  async create(p: {
    groupId: number; title: string; description?: string; location?: string;
    startsAt: string; endsAt: string; capacity?: number;
  }) {
    if (!p.title?.trim()) throw new BadRequestError('title is required');
    const starts = new Date(p.startsAt);
    const ends = new Date(p.endsAt);
    if (isNaN(starts.getTime()) || isNaN(ends.getTime())) throw new BadRequestError('invalid datetime');
    if (ends <= starts) throw new BadRequestError('endsAt must be after startsAt');

    const e = new Event({
      groupId: p.groupId,
      title: p.title,
      description: p.description,
      location: p.location,
      startsAt: new Date(toSqlDateTime(p.startsAt)),
      endsAt: new Date(toSqlDateTime(p.endsAt)),
      capacity: p.capacity
    });
    return this.repo.create(e);
  }

  get(id: number) { return this.repo.findById(id); }
  listByGroup(groupId: number, limit?: number, offset?: number) {
    return this.repo.listByGroup(groupId, limit, offset);
  }

  async update(id: number, patch: Partial<{ title: string; description: string; location: string; startsAt: string; endsAt: string; capacity: number }>) {
    const e = await this.repo.findById(id);
    if (!e) throw new NotFoundError('event not found');

    if (patch.title !== undefined) e.title = patch.title;
    if (patch.description !== undefined) e.description = patch.description;
    if (patch.location !== undefined) e.location = patch.location;
    if (patch.capacity !== undefined) e.capacity = patch.capacity;
    if (patch.startsAt !== undefined) e.startsAt = new Date(toSqlDateTime(patch.startsAt));
    if (patch.endsAt !== undefined) e.endsAt = new Date(toSqlDateTime(patch.endsAt));
    if (e.endsAt <= e.startsAt) throw new BadRequestError('endsAt must be after startsAt');

    await this.repo.update(e);
    return e;
  }

  remove(id: number) { return this.repo.delete(id); }
}

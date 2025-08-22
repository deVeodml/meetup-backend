import { Group } from '../domain/Group';
import { GroupRepository } from '../repositories/GroupRepository';
import { BadRequestError, NotFoundError } from '../utils/errors';

export class GroupService {
  constructor(private repo: GroupRepository) {}

  async create(p: { name: string; description?: string; ownerMemberId: number }) {
    if (!p.name?.trim()) throw new BadRequestError('name is required');
    return this.repo.create(new Group(p));
  }
  get(id: number) { return this.repo.findById(id); }
  list(limit?: number, offset?: number) { return this.repo.list(limit, offset); }

  async update(id: number, patch: { name?: string; description?: string }) {
    const g = await this.repo.findById(id);
    if (!g) throw new NotFoundError('group not found');
    if (patch.name !== undefined) g.name = patch.name;
    if (patch.description !== undefined) g.description = patch.description;
    await this.repo.update(g);
    return g;
  }
  remove(id: number) { return this.repo.delete(id); }
}

import { Group } from '../domain/Group';
import { BadRequestError, NotFoundError } from '../utils/errors';
export class GroupService {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async create(p) {
        if (!p.name?.trim())
            throw new BadRequestError('name is required');
        return this.repo.create(new Group(p));
    }
    get(id) { return this.repo.findById(id); }
    list(limit, offset) { return this.repo.list(limit, offset); }
    async update(id, patch) {
        const g = await this.repo.findById(id);
        if (!g)
            throw new NotFoundError('group not found');
        if (patch.name !== undefined)
            g.name = patch.name;
        if (patch.description !== undefined)
            g.description = patch.description;
        await this.repo.update(g);
        return g;
    }
    remove(id) { return this.repo.delete(id); }
}

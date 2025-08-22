import { BaseEntity } from './Base';
export class Group extends BaseEntity {
    name;
    description;
    ownerMemberId;
    constructor(p) {
        super();
        this.id = p.id;
        this.name = p.name;
        this.description = p.description;
        this.ownerMemberId = p.ownerMemberId;
        this.createdAt = p.createdAt;
        this.updatedAt = p.updatedAt;
    }
    static fromRow(r) {
        return new Group({
            id: r.id,
            name: r.name,
            description: r.description ?? undefined,
            ownerMemberId: r.owner_member_id,
            createdAt: r.created_at ? new Date(r.created_at) : undefined,
            updatedAt: r.updated_at ? new Date(r.updated_at) : undefined,
        });
    }
}

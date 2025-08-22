import { BaseEntity } from './Base';
export class Event extends BaseEntity {
    groupId;
    title;
    description;
    location;
    startsAt;
    endsAt;
    capacity;
    constructor(p) {
        super();
        this.id = p.id;
        this.groupId = p.groupId;
        this.title = p.title;
        this.description = p.description;
        this.location = p.location;
        this.startsAt = p.startsAt;
        this.endsAt = p.endsAt;
        this.capacity = p.capacity;
        this.createdAt = p.createdAt;
        this.updatedAt = p.updatedAt;
    }
    static fromRow(r) {
        return new Event({
            id: r.id,
            groupId: r.group_id,
            title: r.title,
            description: r.description ?? undefined,
            location: r.location ?? undefined,
            startsAt: new Date(r.starts_at),
            endsAt: new Date(r.ends_at),
            capacity: r.capacity ?? undefined,
            createdAt: r.created_at ? new Date(r.created_at) : undefined,
            updatedAt: r.updated_at ? new Date(r.updated_at) : undefined,
        });
    }
}

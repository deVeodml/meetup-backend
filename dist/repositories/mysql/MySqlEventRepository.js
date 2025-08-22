import { Event } from '../../domain/Event';
import { getPool } from '../../db';
export class MySqlEventRepository {
    async create(e) {
        const [r] = await getPool().execute(`INSERT INTO events (group_id, title, description, location, starts_at, ends_at, capacity)
       VALUES (?,?,?,?,?,?,?)`, [e.groupId, e.title, e.description ?? null, e.location ?? null, e.startsAt, e.endsAt, e.capacity ?? null]);
        e.id = r.insertId;
        return e;
    }
    async findById(id) {
        const [rows] = await getPool().execute('SELECT * FROM events WHERE id=?', [id]);
        return rows.length ? Event.fromRow(rows[0]) : null;
    }
    async listByGroup(groupId, limit = 50, offset = 0) {
        const [rows] = await getPool().execute('SELECT * FROM events WHERE group_id=? ORDER BY starts_at DESC LIMIT ? OFFSET ?', [groupId, limit, offset]);
        return rows.map(Event.fromRow);
    }
    async update(e) {
        await getPool().execute(`UPDATE events SET title=?, description=?, location=?, starts_at=?, ends_at=?, capacity=? WHERE id=?`, [e.title, e.description ?? null, e.location ?? null, e.startsAt, e.endsAt, e.capacity ?? null, e.id]);
    }
    async delete(id) {
        await getPool().execute('DELETE FROM events WHERE id=?', [id]);
    }
}

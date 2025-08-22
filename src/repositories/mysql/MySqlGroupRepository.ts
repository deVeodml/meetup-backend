import { Group } from '../../domain/Group';
import { GroupRepository } from '../GroupRepository';
import { getPool } from '../../db';

export class MySqlGroupRepository implements GroupRepository {
  async create(g: Group): Promise<Group> {
    const [r]: any = await getPool().execute(
      'INSERT INTO meetup_groups (name, description, owner_member_id) VALUES (?,?,?)',
      [g.name, g.description ?? null, g.ownerMemberId]
    );
    g.id = r.insertId;
    return g;
  }
  async findById(id: number): Promise<Group | null> {
    const [rows]: any = await getPool().execute('SELECT * FROM meetup_groups WHERE id=?', [id]);
    return rows.length ? Group.fromRow(rows[0]) : null;
  }
  async list(limit = 20, offset = 0): Promise<Group[]> {
    const [rows]: any = await getPool().execute(
      'SELECT * FROM meetup_groups ORDER BY id DESC LIMIT ? OFFSET ?',
      [limit, offset]
    );
    return rows.map(Group.fromRow);
  }
  async update(g: Group): Promise<void> {
    await getPool().execute(
      'UPDATE meetup_groups SET name=?, description=? WHERE id=?',
      [g.name, g.description ?? null, g.id]
    );
  }
  async delete(id: number): Promise<void> {
    await getPool().execute('DELETE FROM meetup_groups WHERE id=?', [id]);
  }
}

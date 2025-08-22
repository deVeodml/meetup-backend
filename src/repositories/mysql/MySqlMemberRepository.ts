import { Member } from '../../domain/Member';
import { MemberRepository } from '../MemberRepository';
import { getPool } from '../../db';

export class MySqlMemberRepository implements MemberRepository {
  async create(m: Member): Promise<Member> {
    const [r]: any = await getPool().execute(
      'INSERT INTO members (display_name, email) VALUES (?, ?)',
      [m.displayName, m.email ?? null]
    );
    m.id = r.insertId;
    return m;
  }

  async findById(id: number): Promise<Member | null> {
    const [rows]: any = await getPool().execute('SELECT * FROM members WHERE id=?', [id]);
    return rows.length ? Member.fromRow(rows[0]) : null;
  }

  async findByEmail(email: string): Promise<Member | null> {
    const [rows]: any = await getPool().execute('SELECT * FROM members WHERE email=?', [email]);
    return rows.length ? Member.fromRow(rows[0]) : null;
  }

  async search(q?: string, limit = 20, offset = 0): Promise<Member[]> {
    // 숫자 보정(음수/NaN 방지 + 과한 값 제한)
    const lim = Math.max(1, Math.min(100, Number(limit) || 20));
    const off = Math.max(0, Number(offset) || 0);

    if (q && q.trim()) {
      const like = `%${q.trim()}%`;
      const [rows]: any = await getPool().query(
        'SELECT * FROM members WHERE display_name LIKE ? OR email LIKE ? ORDER BY id DESC LIMIT ? OFFSET ?',
        [like, like, limit, offset]
      );
      return rows.map(Member.fromRow);
    } else {
      const [rows]: any = await getPool().query(
        'SELECT * FROM members ORDER BY id DESC LIMIT ? OFFSET ?',
        [limit, offset]
      );
      return rows.map(Member.fromRow);
    }
  }

  async update(m: Member): Promise<void> {
    await getPool().execute(
      'UPDATE members SET display_name=?, email=? WHERE id=?',
      [m.displayName, m.email ?? null, m.id]
    );
  }

  async delete(id: number): Promise<void> {
    await getPool().execute('DELETE FROM members WHERE id=?', [id]);
  }

  async countDependencies(memberId: number): Promise<{ memberships: number; rsvps: number; ownsGroups: number }> {
    const [rows]: any = await getPool().query(
      `
      SELECT
        (SELECT COUNT(*) FROM group_memberships WHERE member_id=?) AS memberships,
        (SELECT COUNT(*) FROM rsvps WHERE member_id=?) AS rsvps,
        (SELECT COUNT(*) FROM meetup_groups WHERE owner_member_id=?) AS ownsGroups
      `,
      [memberId, memberId, memberId]
    );
    return rows[0];
  }

  async deleteMembershipsByMember(memberId: number): Promise<void> {
    await getPool().execute('DELETE FROM group_memberships WHERE member_id=?', [memberId]);
  }

  async deleteRsvpsByMember(memberId: number): Promise<void> {
    await getPool().execute('DELETE FROM rsvps WHERE member_id=?', [memberId]);
  }
}

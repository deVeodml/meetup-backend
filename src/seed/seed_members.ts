import 'dotenv/config';
import { getPool } from '../db';

type RSVPStatus = 'going' | 'maybe' | 'declined';

async function upsertMember(displayName: string, email: string): Promise<number> {
  const pool = getPool();
  await pool.execute(
    // email UNIQUE를 이용한 업서트
    'INSERT INTO members (display_name, email) VALUES (?, ?) ON DUPLICATE KEY UPDATE display_name=VALUES(display_name)',
    [displayName, email]
  );
  const [rows]: any = await pool.execute('SELECT id FROM members WHERE email=?', [email]);
  return rows[0].id as number;
}

async function ensureGroup(name: string, ownerMemberId: number, description?: string): Promise<number> {
  const pool = getPool();
  const [found]: any = await pool.execute('SELECT id FROM meetup_groups WHERE name=?', [name]);
  if (found.length) return found[0].id as number;

  const [r]: any = await pool.execute(
    'INSERT INTO meetup_groups (name, description, owner_member_id) VALUES (?,?,?)',
    [name, description ?? null, ownerMemberId]
  );
  return r.insertId as number;
}

async function addMembership(groupId: number, memberId: number, role: 'owner' | 'admin' | 'member' = 'member') {
  const pool = getPool();
  // UNIQUE (group_id, member_id)라 중복이면 무시
  await pool.execute(
    'INSERT IGNORE INTO group_memberships (group_id, member_id, member_role) VALUES (?,?,?)',
    [groupId, memberId, role]
  );
}

async function insertEventIfNotExists(
  groupId: number,
  title: string,
  startsAt: string, // 'YYYY-MM-DD HH:mm:ss'
  endsAt: string,
  location?: string,
  description?: string,
  capacity?: number
): Promise<number> {
  const pool = getPool();

  // 같은 groupId + title + starts_at 조합이 있으면 건너뜀
  const [exists]: any = await pool.execute(
    'SELECT id FROM events WHERE group_id=? AND title=? AND starts_at=?',
    [groupId, title, startsAt]
  );
  if (exists.length) return exists[0].id as number;

  const [r]: any = await pool.execute(
    `INSERT INTO events (group_id, title, description, location, starts_at, ends_at, capacity)
     VALUES (?,?,?,?,?,?,?)`,
    [groupId, title, description ?? null, location ?? null, startsAt, endsAt, capacity ?? null]
  );
  return r.insertId as number;
}

async function addRsvp(eventId: number, memberId: number, status: RSVPStatus = 'going', note?: string) {
  const pool = getPool();
  // UNIQUE (event_id, member_id)라 중복이면 무시
  await pool.execute(
    'INSERT IGNORE INTO rsvps (event_id, member_id, status, note) VALUES (?,?,?,?)',
    [eventId, memberId, status, note ?? null]
  );
}

function pad(n: number, len = 2) {
  return String(n).padStart(len, '0');
}
function dt(y: number, m: number, d: number, hh = 9, mm = 0, ss = 0) {
  // YYYY-MM-DD HH:mm:ss
  return `${y}-${pad(m)}-${pad(d)} ${pad(hh)}:${pad(mm)}:${pad(ss)}`;
}

async function main() {
  const pool = getPool();

  console.log('🔎 프리체크: 기본 그룹이 없으면 최소 셋업 보강');
  // 기본 멤버 몇 명 확보
  const owner1 = await upsertMember('운영자1', 'owner1@example.com');
  const owner2 = await upsertMember('운영자2', 'owner2@example.com');
  const owner3 = await upsertMember('운영자3', 'owner3@example.com');

  // 기본/보강 그룹 확보
  const g1 = await ensureGroup('서울 클라이밍', owner1, '주말 볼더/리드 모임(보강)');
  const g2 = await ensureGroup('강남 개발 스터디', owner2, '백엔드/아키텍처(보강)');
  const g3 = await ensureGroup('한강 러닝', owner3, '주말 아침 러닝(보강)');

  console.log('👤 멤버 30명 보강(upsert)');
  const memberIds: number[] = [];
  for (let i = 1; i <= 30; i++) {
    const email = `user${pad(i, 3)}@example.com`;
    const id = await upsertMember(`사용자${pad(i, 3)}`, email);
    memberIds.push(id);
  }

  console.log('🧩 그룹 멤버십 대량 추가(중복 무시)');
  for (const id of memberIds.slice(0, 15)) await addMembership(g1, id, 'member');
  for (const id of memberIds.slice(10, 25)) await addMembership(g2, id, 'member');
  for (const id of memberIds.slice(20, 30)) await addMembership(g3, id, 'member');
  // 일부는 admin으로 지정
  for (const id of memberIds.slice(1, 3)) await addMembership(g1, id, 'admin');
  for (const id of memberIds.slice(11, 13)) await addMembership(g2, id, 'admin');

  console.log('📅 이벤트 보강(중복 체크 후 삽입)');
  // 2025년 하반기 예시 일정
  const e1 = await insertEventIfNotExists(g1, '9월 볼더 세션', dt(2025, 9, 7, 10, 0, 0), dt(2025, 9, 7, 12, 30, 0), '클라이밍짐 A', '기초', 12);
  const e2 = await insertEventIfNotExists(g1, '10월 리드 수업', dt(2025, 10, 5, 10, 0, 0), dt(2025, 10, 5, 12, 0, 0), '클라이밍짐 B', '초급', 10);
  const e3 = await insertEventIfNotExists(g2, 'DDD 스터디 1회차', dt(2025, 9, 3, 19, 30, 0), dt(2025, 9, 3, 21, 30, 0), '선릉 스터디룸', '도메인 모델', 20);
  const e4 = await insertEventIfNotExists(g2, 'OTel 핸즈온', dt(2025, 9, 10, 19, 30, 0), dt(2025, 9, 10, 21, 0, 0), '강남 위워크', '관측성', 18);
  const e5 = await insertEventIfNotExists(g3, '한강 10K 러닝(가을)', dt(2025, 9, 14, 7, 0, 0), dt(2025, 9, 14, 8, 30, 0), '잠실나들목', '페이스 5:30', 30);
  const e6 = await insertEventIfNotExists(g3, '템포런 특훈', dt(2025, 9, 21, 7, 0, 0), dt(2025, 9, 21, 8, 20, 0), '뚝섬유원지', 'LT 향상', 25);

  console.log('✅ RSVP 보강(중복 무시)');
  const events = [e1, e2, e3, e4, e5, e6];
  const statuses: RSVPStatus[] = ['going', 'maybe', 'declined'];
  for (const [idx, ev] of events.entries()) {
    // 각 이벤트마다 첫 8명 참여(상태는 순환)
    for (let i = 0; i < 8 && i < memberIds.length; i++) {
      const status = statuses[(idx + i) % statuses.length];
      await addRsvp(ev, memberIds[i], status);
    }
  }

  // 삭제/검증 시나리오용 멤버 추가
  console.log('🧪 삭제/검증 시나리오 멤버 추가');
  const freeMember = await upsertMember('삭제자유', 'free@example.com'); // 의존성 없음
  const depsMember = await upsertMember('의존있음', 'deps@example.com'); // membership+RSVP만
  const ownerMember = await upsertMember('오너맴버', 'owner-only@example.com'); // 그룹 오너

  await addMembership(g2, depsMember, 'member');
  await addRsvp(e3, depsMember, 'going');

  const gOwner = await ensureGroup('삭제불가 테스트 그룹', ownerMember, '오너가 있어 삭제 막힘 시나리오');

  // 요약 출력
  const [m]: any = await pool.query('SELECT COUNT(*) AS c FROM members');
  const [g]: any = await pool.query('SELECT COUNT(*) AS c FROM meetup_groups');
  const [gm]: any = await pool.query('SELECT COUNT(*) AS c FROM group_memberships');
  const [e]: any = await pool.query('SELECT COUNT(*) AS c FROM events');
  const [r]: any = await pool.query('SELECT COUNT(*) AS c FROM rsvps');

  console.log('--- seed:more summary ---');
  console.log('members          :', m[0].c);
  console.log('meetup_groups    :', g[0].c);
  console.log('group_memberships:', gm[0].c);
  console.log('events           :', e[0].c);
  console.log('rsvps            :', r[0].c);

  const [sample]: any = await pool.query(`
    SELECT g.name AS group_name, e.title, e.starts_at, COUNT(r.id) AS rsvp_cnt
    FROM events e
    JOIN meetup_groups g ON g.id = e.group_id
    LEFT JOIN rsvps r ON r.event_id = e.id
    GROUP BY e.id
    ORDER BY e.starts_at
    LIMIT 10
  `);
  console.table(sample);

  await pool.end();
}

main().catch((err) => {
  console.error('❌ seed:more failed:', err);
  process.exit(1);
});

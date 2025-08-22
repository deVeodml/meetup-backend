/*
  * 데이터베이스 샘플 데이터 삽입 스크립트
  */
import 'dotenv/config';
import { getPool } from '../db';
async function main() {
    const pool = getPool();
    // 1) 깨끗하게 초기화 (FK 끄고 TRUNCATE)
    console.log('🔧 Truncating tables...');
    await pool.execute('SET FOREIGN_KEY_CHECKS = 0');
    await pool.execute('TRUNCATE TABLE rsvps');
    await pool.execute('TRUNCATE TABLE events');
    await pool.execute('TRUNCATE TABLE group_memberships');
    await pool.execute('TRUNCATE TABLE meetup_groups');
    await pool.execute('TRUNCATE TABLE members');
    await pool.execute('SET FOREIGN_KEY_CHECKS = 1');
    // 2) 기본 데이터 삽입
    console.log('👤 Inserting members...');
    await pool.query(`
    INSERT INTO members (display_name, email) VALUES
    ('홍다의', 'hong@example.com'),
    ('김아라',  'ara@example.com'),
    ('박준호',  'junho@example.com'),
    ('이민지',  'minji@example.com'),
    ('Chloe Kim','chloe@example.com')
  `);
    console.log('👥 Inserting meetup_groups...');
    // owners: members 1, 2, 3
    await pool.query(`
    INSERT INTO meetup_groups (name, description, owner_member_id) VALUES
    ('서울 클라이밍', '주말 볼더/리드 모임', 1),
    ('강남 개발 스터디', '백엔드/아키텍처 스터디', 2),
    ('한강 러닝', '토/일 오전 러닝 모임', 3)
  `);
    console.log('🧩 Inserting group_memberships...');
    await pool.query(`
    INSERT INTO group_memberships (group_id, member_id, member_role) VALUES
    -- group 1
    (1, 1, 'owner'),
    (1, 2, 'admin'),
    (1, 3, 'member'),
    (1, 4, 'member'),
    -- group 2
    (2, 2, 'owner'),
    (2, 1, 'admin'),
    (2, 5, 'member'),
    -- group 3
    (3, 3, 'owner'),
    (3, 4, 'member'),
    (3, 5, 'member')
  `);
    console.log('📅 Inserting events...');
    await pool.query(`
    INSERT INTO events (group_id, title, description, location, starts_at, ends_at, capacity) VALUES
    -- group 1: 클라이밍
    (1, '8월 주말 볼더', '왕십리 볼더링', '클라이밍짐 A', '2025-08-23 10:00:00', '2025-08-23 13:00:00', 12),
    (1, '9월 리드 세션', '초급 리드 특강', '클라이밍짐 B', '2025-09-06 10:00:00', '2025-09-06 12:30:00', 10),
    -- group 2: 개발 스터디
    (2, 'NestJS 아키텍처', '레이어드/DI 패턴', '강남 위워크', '2025-08-27 19:30:00', '2025-08-27 21:30:00', 20),
    (2, '관측성 스터디', 'OpenTelemetry 핸즈온', '선릉 스터디룸', '2025-09-03 19:30:00', '2025-09-03 21:30:00', 18),
    -- group 3: 러닝
    (3, '한강 10K 러닝', '잠실-잠원 왕복', '잠실나들목', '2025-08-24 07:30:00', '2025-08-24 09:00:00', 30),
    (3, '복합 인터벌', '4x1K @ 5K 페이스', '뚝섬유원지', '2025-08-31 07:00:00', '2025-08-31 08:30:00', 25)
  `);
    console.log('✅ Inserting rsvps...');
    // 위 이벤트가 1~6 ID로 들어갔다고 가정
    await pool.query(`
    INSERT INTO rsvps (event_id, member_id, status, note) VALUES
    (1, 1, 'going',   '새 볼더화 테스트'),
    (1, 2, 'going',   NULL),
    (1, 3, 'maybe',   '시간 조율 중'),
    (2, 1, 'going',   NULL),
    (3, 2, 'going',   '발표 준비'),
    (3, 5, 'declined','일정 겹침'),
    (4, 1, 'going',   NULL),
    (5, 3, 'going',   '페이스 메이커'),
    (5, 4, 'maybe',   NULL),
    (6, 5, 'going',   NULL)
  `);
    // 3) 결과 출력
    const [m] = await pool.query('SELECT COUNT(*) AS c FROM members');
    const [g] = await pool.query('SELECT COUNT(*) AS c FROM meetup_groups');
    const [gm] = await pool.query('SELECT COUNT(*) AS c FROM group_memberships');
    const [e] = await pool.query('SELECT COUNT(*) AS c FROM events');
    const [r] = await pool.query('SELECT COUNT(*) AS c FROM rsvps');
    console.log('--- seed summary ---');
    console.log('members          :', m[0].c);
    console.log('meetup_groups    :', g[0].c);
    console.log('group_memberships:', gm[0].c);
    console.log('events           :', e[0].c);
    console.log('rsvps            :', r[0].c);
    // 간단 예시 조회
    const [rows] = await pool.query(`
    SELECT g.id AS group_id, g.name AS group_name, e.title, e.starts_at
    FROM meetup_groups g
    JOIN events e ON e.group_id = g.id
    ORDER BY e.starts_at
    LIMIT 10
  `);
    console.table(rows);
    // 종료
    await pool.end();
}
main().catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
});

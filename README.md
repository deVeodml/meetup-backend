# Meetup Backend (Node.js · TypeScript · MySQL)

모임(그룹/이벤트/멤버) 관리를 위한 **REST API 백엔드**입니다.  
**Express + TypeScript + mysql2** 기반의 **객체지향 레이어드 구조**(Domain → Repository → Service → Route)로 구성되어 있습니다.

---

## 목차
- [주요 기능](#주요-기능)
- [기술 스택](#기술-스택)
- [프로젝트 구조](#프로젝트-구조)
- [빠른 시작](#빠른-시작)
  - [설치](#설치)
  - [환경 변수](#환경-변수)
  - [데이터베이스-스키마](#데이터베이스-스키마)
  - [스크립트](#스크립트)
  - [실행](#실행)
- [시드(테스트 데이터)](#시드테스트-데이터)
- [API 엔드포인트](#api-엔드포인트)
- [cURL 예시](#curl-예시)
- [개발 팁 / 트러블슈팅](#개발-팁--트러블슈팅)
- [라이선스](#라이선스)

---

## 주요 기능
- **Member**: 생성/조회/수정/삭제, 키워드 검색(`q`)
- **Group**: 생성/조회/수정/삭제
- **Event**: 생성/조회/수정/삭제, 그룹별 목록 조회
- **Seed 스크립트**: 초기화/증분 데이터 주입
- **유효성 검증**: `zod` 기반 요청 바디 검증
- **로그**: `pino` 기반 요청 로그

---

## 기술 스택
- **Runtime**: Node.js 20+
- **언어/라이브러리**: TypeScript 5, Express 4, Zod, mysql2/promise, dotenv, cors, pino, pino-http
- **모듈 시스템**: ESM (`"type": "module"`)

---

## 프로젝트 구조
```
src/
  app.ts                 # Express 초기화/미들웨어/라우팅/에러 핸들러
  index.ts               # 서버 엔트리
  db.ts                  # mysql2 풀
  utils/
    errors.ts            # AppError/NotFoundError/BadRequestError
    validate.ts          # zod 검증 미들웨어
    datetime.ts          # ISO → SQL DATETIME 변환
  domain/
    Base.ts
    Member.ts
    Group.ts
    Event.ts
  repositories/
    MemberRepository.ts
    GroupRepository.ts
    EventRepository.ts
    mysql/
      MySqlMemberRepository.ts
      MySqlGroupRepository.ts
      MySqlEventRepository.ts
  services/
    MemberService.ts
    GroupService.ts
    EventService.ts
  routes/
    members.route.ts
    groups.route.ts
    events.route.ts
  seed.ts                # 전체 초기화 시드
  seed_members.ts        # 증분 시드(중복 방지)
```

---

## 빠른 시작

### 설치
```bash
npm i
```

### 환경 변수
프로젝트 루트에 `.env` 파일을 생성하세요:
```dotenv
PORT=8080
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=user001
DB_PASSWORD=비밀번호
DB_NAME=meetupdb
DB_POOL_SIZE=10
```

### 데이터베이스 스키마
아래 SQL을 MySQL에 실행하세요(백틱 없음, 예약어 회피용 `meetup_groups` 사용):
```sql
CREATE DATABASE IF NOT EXISTS meetupdb CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE meetupdb;

CREATE TABLE IF NOT EXISTS members (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  display_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS meetup_groups (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  description TEXT,
  owner_member_id BIGINT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_groups_owner FOREIGN KEY (owner_member_id) REFERENCES members(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS group_memberships (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  group_id BIGINT NOT NULL,
  member_id BIGINT NOT NULL,
  member_role ENUM('owner','admin','member') NOT NULL DEFAULT 'member',
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_group_member (group_id, member_id),
  CONSTRAINT fk_gm_group FOREIGN KEY (group_id) REFERENCES meetup_groups(id),
  CONSTRAINT fk_gm_member FOREIGN KEY (member_id) REFERENCES members(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  group_id BIGINT NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  location VARCHAR(200),
  starts_at DATETIME NOT NULL,
  ends_at DATETIME NOT NULL,
  capacity INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_events_group FOREIGN KEY (group_id) REFERENCES meetup_groups(id),
  INDEX idx_events_group (group_id, starts_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rsvps (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  event_id BIGINT NOT NULL,
  member_id BIGINT NOT NULL,
  status ENUM('going','maybe','declined') NOT NULL DEFAULT 'going',
  note VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_rsvp (event_id, member_id),
  CONSTRAINT fk_rsvps_event FOREIGN KEY (event_id) REFERENCES events(id),
  CONSTRAINT fk_rsvps_member FOREIGN KEY (member_id) REFERENCES members(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### 스크립트
`package.json` 일부:
```json
{
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node dist/index.js",
    "seed": "tsx src/seed.ts",
    "seed:more": "tsx src/seed_members.ts"
  }
}
```

### 실행
```bash
# 개발 모드(핫 리로드)
npm run dev

# 프로덕션 빌드/실행
npm run build
npm start
```

---

## 시드(테스트 데이터)
- **전체 초기화 후 기본 데이터 삽입**
  ```bash
  npm run seed
  ```
- **여러 번 실행해도 중복 없이 보강**
  ```bash
  npm run seed:more
  ```

---

## API 엔드포인트

### Health
```
GET /health
```

### Members
```
GET    /v1/members                # ?q=keyword&limit=20&offset=0
GET    /v1/members/:id
POST   /v1/members                # { displayName, email? }
PATCH  /v1/members/:id            # { displayName?, email? }
DELETE /v1/members/:id            # ?force=true 지원 (멤버십/RSVP 동시 삭제)
```

### Groups
```
GET    /v1/groups                 # ?limit=20&offset=0
GET    /v1/groups/:id
POST   /v1/groups                 # { name, description?, ownerMemberId }
PATCH  /v1/groups/:id             # { name?, description? }
DELETE /v1/groups/:id
```

### Events
```
GET    /v1/events/:id
GET    /v1/events/group/:groupId  # ?limit=50&offset=0
POST   /v1/events                  # { groupId, title, startsAt, endsAt, ... }
PATCH  /v1/events/:id
DELETE /v1/events/:id
```

---

## cURL 예시
```bash
# 1) 헬스체크
curl http://localhost:8080/health

# 2) 멤버 생성
curl -X POST http://localhost:8080/v1/members   -H "Content-Type: application/json"   -d '{"displayName":"홍길동","email":"hong@example.com"}'

# 3) 그룹 생성(멤버 id 필요)
curl -X POST http://localhost:8080/v1/groups   -H "Content-Type: application/json"   -d '{"name":"서울 스터디","description":"백엔드","ownerMemberId":1}'

# 4) 이벤트 생성
curl -X POST http://localhost:8080/v1/events   -H "Content-Type: application/json"   -d '{"groupId":1,"title":"9월 정기","location":"선릉","startsAt":"2025-09-03T19:30:00+09:00","endsAt":"2025-09-03T21:30:00+09:00","capacity":20}'

# 5) 목록/검색
curl "http://localhost:8080/v1/members?q=example&limit=10&offset=0"
curl "http://localhost:8080/v1/groups?limit=10&offset=0"
curl "http://localhost:8080/v1/events/group/1?limit=10&offset=0"
```

---

## 개발 팁 / 트러블슈팅
- **ESM import 경로**: `"type":"module"` 환경에선 로컬 import 시 **`.js` 확장자**를 명시하세요.  
  예) `import { createApp } from './app.js'`
- **LIMIT/OFFSET 바인딩 오류(ER_WRONG_ARGUMENTS)**:  
  `mysql2`의 `execute` 대신 `query` 사용, 또는 `CAST(? AS UNSIGNED)`로 명시적 캐스팅.
- **127.0.0.1 vs localhost**:  
  로컬 MySQL 접속은 `127.0.0.1`(TCP) 권장. 권한은 `user@127.0.0.1`에 부여.
- **권한 에러**:  
  개발용 권한 예시  
  ```sql
  GRANT ALL PRIVILEGES ON meetupdb.* TO 'user001'@'127.0.0.1';
  FLUSH PRIVILEGES;
  ```

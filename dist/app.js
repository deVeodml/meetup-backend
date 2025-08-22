// 라우팅 및 미들웨어 설정을 포함하는 Express 앱 생성 함수
// CORS, JSON 파싱, 로깅 미들웨어를 설정하고, 기본 라우트와 헬스 체크 라우트를 정의
// 그룹과 이벤트 관련 라우트를 설정하고, 공통 에러 핸들러를 추가
// 앱을 반환하여 서버가 사용할 수 있도록 함
import express from 'express';
import cors from 'cors';
import pinoHttp from 'pino-http';
import groupsRoute from './routes/groups.route';
import eventsRoute from './routes/events.route';
import membersRoute from './routes/members.route';
export function createApp() {
    const app = express();
    app.use(cors());
    app.use(express.json());
    app.use(pinoHttp());
    app.get('/', (_req, res) => res.send('Meetup API'));
    app.get('/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));
    app.use('/v1/groups', groupsRoute); // 그룹 관련 라우트 설정
    app.use('/v1/events', eventsRoute); // 이벤트 관련 라우트 설정
    app.use('/v1/members', membersRoute); // 멤버 관련 라우트 설정
    // 공통 에러 핸들러
    app.use((err, _req, res, _next) => {
        console.error(err);
        const status = (err?.status && Number.isInteger(err.status)) ? err.status : 500;
        res.status(status).json({ ok: false, error: err?.message || 'Internal Server Error' });
    });
    return app;
}

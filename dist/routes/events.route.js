// 라우팅 및 이벤트 관련 서비스와 레포지토리를 설정하는 Express 라우터 모듈
// 이벤트 관련 CRUD 작업을 처리하는 라우트 정의
// events 도메인의 이벤트 목록 조회, 단일 이벤트 조회, 생성, 수정, 삭제 기능을 제공
import { Router } from 'express';
import { z } from 'zod';
import { EventService } from '../services/EventService';
import { MySqlEventRepository } from '../repositories/mysql/MySqlEventRepository';
import { validate } from '../utils/validate';
const router = Router();
const service = new EventService(new MySqlEventRepository());
router.get('/group/:groupId', async (req, res, next) => {
    try {
        const groupId = Number(req.params.groupId);
        const limit = Number(req.query.limit || 50);
        const offset = Number(req.query.offset || 0);
        const data = await service.listByGroup(groupId, limit, offset);
        res.json({ ok: true, data });
    }
    catch (e) {
        next(e);
    }
});
router.get('/:id', async (req, res, next) => {
    try {
        const item = await service.get(Number(req.params.id));
        if (!item)
            return res.status(404).json({ ok: false, error: 'not found' });
        res.json({ ok: true, data: item });
    }
    catch (e) {
        next(e);
    }
});
router.post('/', validate(z.object({
    groupId: z.number().int().positive(),
    title: z.string().min(1),
    description: z.string().optional(),
    location: z.string().optional(),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
    capacity: z.number().int().positive().optional()
})), async (req, res, next) => {
    try {
        const created = await service.create(req.body);
        res.status(201).json({ ok: true, data: created });
    }
    catch (e) {
        next(e);
    }
});
router.patch('/:id', validate(z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    location: z.string().optional(),
    startsAt: z.string().datetime().optional(),
    endsAt: z.string().datetime().optional(),
    capacity: z.number().int().positive().optional()
})), async (req, res, next) => {
    try {
        const updated = await service.update(Number(req.params.id), req.body);
        res.json({ ok: true, data: updated });
    }
    catch (e) {
        next(e);
    }
});
router.delete('/:id', async (req, res, next) => {
    try {
        await service.remove(Number(req.params.id));
        res.json({ ok: true });
    }
    catch (e) {
        next(e);
    }
});
export default router;

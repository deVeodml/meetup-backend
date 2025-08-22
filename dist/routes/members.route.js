import { Router } from 'express';
import { z } from 'zod';
import { MemberService } from '../services/MemberService';
import { MySqlMemberRepository } from '../repositories/mysql/MySqlMemberRepository';
import { validate } from '../utils/validate';
const router = Router();
const service = new MemberService(new MySqlMemberRepository());
// 목록/검색
// GET /v1/members?q=ara&limit=20&offset=0
router.get('/', async (req, res, next) => {
    try {
        const q = typeof req.query.q === 'string' ? req.query.q : undefined;
        const limit = Number(req.query.limit || 20);
        const offset = Number(req.query.offset || 0);
        const data = await service.search(q, limit, offset);
        res.json({ ok: true, data });
    }
    catch (e) {
        next(e);
    }
});
// 상세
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
// 생성
router.post('/', validate(z.object({
    displayName: z.string().min(1),
    email: z.string().email().optional()
})), async (req, res, next) => {
    try {
        const created = await service.create(req.body);
        res.status(201).json({ ok: true, data: created });
    }
    catch (e) {
        next(e);
    }
});
// 수정
router.patch('/:id', validate(z.object({
    displayName: z.string().min(1).optional(),
    email: z.string().email().nullable().optional()
})), async (req, res, next) => {
    try {
        const updated = await service.update(Number(req.params.id), req.body);
        res.json({ ok: true, data: updated });
    }
    catch (e) {
        next(e);
    }
});
// 삭제 (?force=true 지원)
router.delete('/:id', async (req, res, next) => {
    try {
        const force = ['1', 'true', 'yes'].includes(String(req.query.force || '').toLowerCase());
        await service.remove(Number(req.params.id), force);
        res.json({ ok: true });
    }
    catch (e) {
        next(e);
    }
});
export default router;

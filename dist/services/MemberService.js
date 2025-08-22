import { Member } from '../domain/Member';
import { AppError, BadRequestError, NotFoundError } from '../utils/errors';
function isValidEmail(email) {
    if (!email)
        return true;
    // 간단 체크 (필요하면 정교화 가능)
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
export class MemberService {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async create(p) {
        if (!p.displayName?.trim())
            throw new BadRequestError('displayName is required');
        if (!isValidEmail(p.email))
            throw new BadRequestError('invalid email');
        // 이메일 중복(선제 체크; DB UNIQUE도 있음)
        if (p.email) {
            const dup = await this.repo.findByEmail(p.email);
            if (dup)
                throw new BadRequestError('email already exists');
        }
        const m = new Member({ displayName: p.displayName, email: p.email });
        return this.repo.create(m);
    }
    get(id) {
        return this.repo.findById(id);
    }
    search(q, limit, offset) {
        return this.repo.search(q, limit, offset);
    }
    async update(id, patch) {
        const m = await this.repo.findById(id);
        if (!m)
            throw new NotFoundError('member not found');
        if (patch.displayName !== undefined) {
            if (!patch.displayName.trim())
                throw new BadRequestError('displayName cannot be empty');
            m.displayName = patch.displayName;
        }
        if (patch.email !== undefined) {
            if (!isValidEmail(patch.email))
                throw new BadRequestError('invalid email');
            if (patch.email && patch.email !== m.email) {
                const dup = await this.repo.findByEmail(patch.email);
                if (dup && dup.id !== id)
                    throw new BadRequestError('email already exists');
            }
            m.email = patch.email;
        }
        await this.repo.update(m);
        return m;
    }
    /**
     * force=true면 이 회원의 rsvps, memberships는 삭제하고 회원을 삭제.
     * 단, 본인이 owner인 meetup_groups가 있으면 삭제/강제불가 (사전 양도 또는 그룹 삭제 필요)
     */
    async remove(id, force = false) {
        const m = await this.repo.findById(id);
        if (!m)
            throw new NotFoundError('member not found');
        const dep = await this.repo.countDependencies(id);
        if (dep.ownsGroups > 0) {
            throw new AppError(`member owns ${dep.ownsGroups} group(s); transfer ownership or delete group(s) first`, 409);
        }
        if ((dep.memberships > 0 || dep.rsvps > 0) && force) {
            if (dep.rsvps > 0)
                await this.repo.deleteRsvpsByMember(id);
            if (dep.memberships > 0)
                await this.repo.deleteMembershipsByMember(id);
        }
        else if (dep.memberships > 0 || dep.rsvps > 0) {
            throw new AppError(`has dependencies (memberships:${dep.memberships}, rsvps:${dep.rsvps}); use force=true`, 409);
        }
        await this.repo.delete(id);
    }
}

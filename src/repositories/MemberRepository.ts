import { Member } from '../domain/Member';

export interface MemberRepository {
  create(m: Member): Promise<Member>;
  findById(id: number): Promise<Member | null>;
  findByEmail(email: string): Promise<Member | null>;
  search(q?: string, limit?: number, offset?: number): Promise<Member[]>;
  update(m: Member): Promise<void>;
  delete(id: number): Promise<void>;

  // 삭제 전 의존성 점검/정리
  countDependencies(memberId: number): Promise<{ memberships: number; rsvps: number; ownsGroups: number }>;
  deleteMembershipsByMember(memberId: number): Promise<void>;
  deleteRsvpsByMember(memberId: number): Promise<void>;
}

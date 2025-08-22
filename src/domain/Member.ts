import { BaseEntity } from './Base';

export class Member extends BaseEntity {
  displayName!: string;
  email?: string;
    
  // 생성자 함수로 Member 객체를 초기화
  constructor(p: { id?: number; displayName: string; email?: string; createdAt?: Date }) {
    super();
    this.id = p.id;
    this.displayName = p.displayName;
    this.email = p.email;
    this.createdAt = p.createdAt;
  }

  // 데이터베이스에서 조회된 행을 Member 객체로 변환
  static fromRow(r: any): Member {
    return new Member({
      id: r.id,
      displayName: r.display_name,
      email: r.email ?? undefined,
      createdAt: r.created_at ? new Date(r.created_at) : undefined,
    });
  }
}

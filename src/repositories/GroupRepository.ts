import { Group } from '../domain/Group';

export interface GroupRepository {
  create(g: Group): Promise<Group>;
  findById(id: number): Promise<Group | null>;
  list(limit?: number, offset?: number): Promise<Group[]>;
  update(g: Group): Promise<void>;
  delete(id: number): Promise<void>;
}

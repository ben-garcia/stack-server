import { Repository } from 'typeorm';

import { Workspace } from '../../entity';

interface UserDTO {
  id: number;
  username: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

interface WorkspaceDTO {
  name: string;
  owner: UserDTO;
  teammates: UserDTO[];
}

class WorkspaceService {
  private workspaceRepository: Repository<Workspace>;

  constructor(workspaceRepository: Repository<Workspace>) {
    this.workspaceRepository = workspaceRepository;
  }

  async getUserWorkspacesById(userId: string): Promise<Workspace[]> {
    /* Repository example: { id: 1, name: 'name', owner: { id: 1 } } */
    // return this.workspaceRepository.find({
    //   select: {
    //     id: true,
    //     name: true,
    //     owner: {
    //       id: true
    //     }
    //   },
    //   relations: {
    //     owner: true
    //   },
    //   where: {
    //     owner: {
    //       id: Number(userId)
    //     },
    //   }
    // });

    /* Query Builder example: { id: 1, name: 'name', owner: { id: 1 } } */
    // return this.workspaceRepository
    //   .createQueryBuilder('workspace')
    //   .select(['workspace.id', 'workspace.name', 'owner.id'])
    //   .innerJoin('workspace.owner', 'owner', 'workspace.owner = :userId', { userId })
    //   .getMany();

    /* Query example: { id: 1, name: 'name', ownerId: 1 } */
    return this.workspaceRepository
      .createQueryBuilder('workspace')
      .select('workspace.id', 'id')
      .addSelect('workspace.name', 'name')
      .addSelect('workspace.ownerId', 'ownerId')
      .innerJoin(
        'user_workspaces',
        'user_workspace',
        'user_workspace.workspace = id'
      )
      .innerJoin('users', 'user', 'user.id = user_workspace.user')
      .where('user.id = :userId', { userId })
      .getRawMany();

    /* Query example: {id: 1, name: 'name', ownerId: 1 } */
    //  return this.workspaceRepository.query(`
    //    SELECT
    //      workspaces.id,
    //      workspaces.name,
    //      workspaces."ownerId"
    //    FROM workspaces
    //    INNER JOIN user_workspaces
    //    ON workspaces.id = user_workspaces.workspace
    //    INNER JOIN users
    //    ON user_workspaces.user = users.id
    //    WHERE users.id = $1;
    // `, [userId]);
  }

  async getWorkspaceById(workspaceId: number): Promise<Workspace | null> {
    return this.workspaceRepository.findOne({
      where: { id: workspaceId },
      relations: { teammates: true },
    });
  }

  async create(
    workspace: WorkspaceDTO
  ): Promise<Pick<Workspace, 'id' | 'name' | 'createdAt'>> {
    const newWorkspaceToSave = this.workspaceRepository.create(workspace);
    const savedWorkspace =
      await this.workspaceRepository.save(newWorkspaceToSave);
    const {
      channels: _channels,
      owner: _owner,
      teammates: _teammates,
      updatedAt: _updatedAt,
      ...newWorkspace
    } = savedWorkspace;

    return newWorkspace;
  }
}

export default WorkspaceService;

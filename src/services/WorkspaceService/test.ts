import WorkspaceService from '.';

describe('WorkspaceService', () => {
  let workspaceService: WorkspaceService;
  let mockModel: any;
  function createMockQueryBuilder<T = any>(rawResult: T[] = []) {
    const qb: Record<string, jest.Mock> = {
      select: jest.fn(),
      addSelect: jest.fn(),
      innerJoin: jest.fn(),
      getRawMany: jest.fn().mockResolvedValue(rawResult),
    };

    // Mock the query builder instance methods
    qb.select.mockReturnValue(qb);
    qb.addSelect.mockReturnValue(qb);
    qb.innerJoin.mockReturnValue(qb);

    return qb;
  }

  beforeEach(() => {
    mockModel = {
      createQueryBuilder: jest.fn(createMockQueryBuilder),
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(() => ({
        channels: [],
        teammates: [],
      })),
    };
    workspaceService = new WorkspaceService(mockModel);
  });

  it('should be a module', () => {
    expect(workspaceService).toBeDefined();
  });

  describe('getUserWorkspacesById', () => {
    it('should call the createQueryBuilder method from the model', () => {
      workspaceService.getUserWorkspacesById('1');
      expect(mockModel.createQueryBuilder).toHaveBeenCalledTimes(1);
    });
  });
  describe('getWorkspaceById', () => {
    it('should call the findOne method from the model', () => {
      workspaceService.getWorkspaceById(1);
      expect(mockModel.findOne).toHaveBeenCalledTimes(1);
    });
  });

  describe('create', () => {
    it('should call the create and save methods from the model', () => {
      const user = {
        id: 1,
        username: 'test',
        email: 'test@test.com',
        password: 'testtest',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const workspace = {
        name: 'test',
        owner: user,
        teammates: [user],
      };
      workspaceService.create(workspace);
      expect(mockModel.create).toHaveBeenCalledTimes(1);
      expect(mockModel.create).toHaveBeenCalledWith(workspace);
      expect(mockModel.save).toHaveBeenCalledTimes(1);
    });
  });
});

import { Repository } from 'typeorm';

import { DirectMessage } from '../../entity';

interface UserDTO {
  id: number;
  username: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

interface DirectMessageDTO {
  content: string;
  user: UserDTO;
  workspaceId: number;
}

interface NewDirectMessageDTO {
  id: number;
  content: string;
  workspaceId: number;
  user: {
    username: string;
  };
  createdAt: Date;
}

class DirectMessageService {
  private directMessageRepository: Repository<DirectMessage>;

  constructor(directMessageRepository: Repository<DirectMessage>) {
    this.directMessageRepository = directMessageRepository;
  }

  async getByIds(
    teammateId: number,
    workspaceId: number,
    userId: number
  ): Promise<DirectMessage[]> {
    return this.directMessageRepository.find({
      select: {
        id: true,
        content: true,
        workspaceId: true,
        createdAt: true,
        user: {
          username: true,
        },
      },
      order: { createdAt: 'ASC' },
      relations: { user: true },
      where: [
        { user: { id: teammateId }, workspaceId },
        { user: { id: userId }, workspaceId },
      ],
    });
  }

  async create(directMessage: DirectMessageDTO): Promise<NewDirectMessageDTO> {
    const newDirectMessageToSave =
      this.directMessageRepository.create(directMessage);
    const savedDirectMessage = await this.directMessageRepository.save(
      newDirectMessageToSave
    );

    const {
      updatedAt: _updatedAt,
      user,
      ...newDirectMessage
    } = savedDirectMessage;

    return {
      ...newDirectMessage,
      user: { username: user.username },
    };
  }
}

export default DirectMessageService;

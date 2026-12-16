import { Repository } from 'typeorm';

import { Message } from '../../entity';

interface UserDTO {
  id: number;
  username: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

interface WorkspaceDTO {
  id: number;
  name: string;
  owner: UserDTO;
  teammates: UserDTO[];
  createdAt: Date;
  updatedAt: Date;
}

interface ChannelDTO {
  name: string;
  description: string;
  private: boolean;
  workspace: WorkspaceDTO;
  members: UserDTO[];
}

interface MessageDTO {
  channel: ChannelDTO;
  content: string;
  user: UserDTO;
}

class MessageService {
  private messageRepository: Repository<Message>;

  constructor(messageRepository: Repository<Message>) {
    this.messageRepository = messageRepository;
  }

  async getAllByChannelId(channelId: number): Promise<Message[]> {
    return this.messageRepository.find({
      select: {
        id: true,
        content: true,
        createdAt: true,
        user: {
          username: true,
        },
      },
      where: { channel: { id: channelId } },
      relations: { user: true },
      order: { createdAt: 'ASC' },
    });
  }

  async create(
    message: MessageDTO
  ): Promise<Pick<Message, 'id' | 'content' | 'createdAt'>> {
    const messageToCreate = this.messageRepository.create(message);
    const savedMessage = await this.messageRepository.save(messageToCreate);
    const {
      user: _user,
      channel: _channel,
      updatedAt: _updatedAt,
      ...newMessage
    } = savedMessage;

    return newMessage;
  }
}

export default MessageService;

import { Repository } from 'typeorm';

import { Channel } from '../../entity';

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

interface UpdateChannelDTO {
  name?: string;
  description?: string;
}

class ChannelService {
  private channelRepository: Repository<Channel>;

  constructor(channelRepository: Repository<Channel>) {
    this.channelRepository = channelRepository;
  }

  async getById(channelId: number): Promise<Channel | null> {
    return this.channelRepository.findOne({ where: { id: channelId } });
  }

  async getChannelsByIds(
    userId: string,
    workspaceId: string
  ): Promise<Channel[]> {
    return this.channelRepository.query(`
		    SELECT * FROM channels INNER JOIN channel_members ON channels.id = channel_members.channel AND channel_members.user = ${userId} AND channels."workspaceId" = ${workspaceId} ORDER BY channels.name
    `);
  }

  async getMembersByChannelId(channelId: number): Promise<Channel | null> {
    return this.channelRepository.findOne({
      select: {
        id: true,
        description: true,
        name: true,
        private: true,
        topic: true,
        createdAt: true,
        members: {
          id: true,
          username: true,
        },
      },
      where: { id: channelId },
      relations: {
        members: true,
      },
    });
  }

  async create(
    channel: ChannelDTO
  ): Promise<Pick<Channel, 'id' | 'description' | 'topic' | 'createdAt'>> {
    const newChannel = this.channelRepository.create(channel);
    const savedChannel = await this.channelRepository.save(newChannel);
    const {
      members: _members,
      messages: _messages,
      workspace: _workspace,
      updatedAt: _updatedAt,
      ...updatedChannel
    } = savedChannel;

    return updatedChannel;
  }

  async update(channelId: number, channel: UpdateChannelDTO) {
    return this.channelRepository.update(channelId, channel);
  }
}

export default ChannelService;

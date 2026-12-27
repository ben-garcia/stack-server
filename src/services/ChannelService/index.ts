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
    /*  Query Builder example  */

    // return this.channelRepository
    //   .createQueryBuilder('channel')
    //   .select([
    //     'channel.id',
    //     'channel.name',
    //     'channel.description',
    //     'channel.topic',
    //     'channel.private',
    //     'channel.createdAt'
    //   ])
    //   .addSelect(['workspace.id', 'owner.id'])
    //   .innerJoin('channel.workspace', 'workspace', 'workspace.id = :workspaceId', { workspaceId })
    //   .innerJoin('workspace.owner', 'owner', 'workspace.owner = :userId', { userId })
    //   .orderBy('channel.name')
    //   .getMany();

    /* Repository example */
    // return this.channelRepository.find({
    //   select: {
    //     id: true,
    //     description: true,
    //     name: true,
    //     private: true,
    //     topic: true,
    //     createdAt: true,
    //     workspace: {
    //       id: true,
    //       owner: {
    //         id: true,
    //       },
    //     }
    //   },
    //   relations: {
    //     workspace: {
    //       owner: true
    //     },
    //   },
    //   where: {
    //     workspace: {
    //       id: Number(workspaceId),
    //       owner: {
    //         id: Number(userId)
    //       }
    //     }
    //   },
    //   order: {
    //     name: 'ASC'
    //   }
    // });

    /* Query example */
    return this.channelRepository.query(
      `
      SELECT *
        FROM channels
        INNER JOIN channel_members
        ON channels.id = channel_members.channel
        WHERE channel_members.user = $1
        AND channels."workspaceId" = $2
        ORDER BY channels.name
    `,
      [userId, workspaceId]
    );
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

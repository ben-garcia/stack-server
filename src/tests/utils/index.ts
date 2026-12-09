import Redis from 'ioredis';
import { DataSource } from 'typeorm';

import {
  AuthenticationController,
  ChannelController,
  DirectMessageController,
  MessageController,
  WorkspaceController,
} from '../../controllers';
import {
  ChannelService,
  DirectMessageService,
  MessageService,
  RedisService,
  UserService,
  WorkspaceService,
} from '../../services';
import { Channel, DirectMessage, Message, User, Workspace } from '../../entity';
import { closeRedisClient, getRedisClient } from '../../middlewares/redis';
import App from '../../App';

type Entity = User | Workspace | Channel | Message | DirectMessage;
type Entities =
  | 'users'
  | 'workspaces'
  | 'channels'
  | 'messages'
  | 'directMessages';
type RedisKey =
  | 'sess'
  | 'workspaces'
  | 'teammates'
  | 'channels'
  | 'directMessages'
  | 'members'
  | 'messages';

class TestUtils {
  private connection: DataSource;
  private redisClient: Redis;
  private app: App;

  constructor(connection: DataSource) {
    this.connection = connection;
    this.redisClient = getRedisClient();
    this.initApp();
  }

  async clearTables(...tables: Entities[]): Promise<void> {
    if (tables.includes('messages')) {
      await this.connection
        .getRepository<Message>(Message)
        .query('DELETE FROM messages');
    }
    if (tables.includes('directMessages')) {
      await this.connection
        .getRepository<DirectMessage>(DirectMessage)
        .query('DELETE FROM direct_messages');
    }
    if (tables.includes('channels')) {
      await this.connection
        .getRepository<Channel>(Channel)
        .query('DELETE FROM channels');
    }
    if (tables.includes('workspaces')) {
      await this.connection
        .getRepository<Workspace>(Workspace)
        .query('DELETE FROM user_workspaces');
      await this.connection
        .getRepository<Workspace>(Workspace)
        .query('DELETE FROM workspaces');
    }
    if (tables.includes('users')) {
      await this.connection
        .getRepository<User>(User)
        .query('DELETE FROM users');
    }
  }

  async closeConnection(): Promise<void> {
    if (this.connection.isInitialized) {
      await this.connection.destroy();
    }

    await closeRedisClient();
  }

  /**
   * Delete keysToMatch from the Redis instance.
   *
   * Given that I am testing against a real Redis instance, I need to keepkeys.
   *
   * @param keysToMatch the keys to remove
   */
  async clearKeys(...keysToMatch: RedisKey[]): Promise<void> {
    if (keysToMatch.length === 0) {
      return;
    }

    const keysToDelete: string[] = [];

    const scanCursor = async (cursor: string): Promise<void> => {
      const [nextCursor, keys] = await this.redisClient.scan(
        cursor,
        'COUNT',
        100
      );

      const matched = keys.filter(key =>
        keysToMatch.some(target => key.includes(target as string))
      );
      keysToDelete.push(...matched);

      if (nextCursor !== '0') {
        await scanCursor(nextCursor);
      }
    };

    await scanCursor('0');

    if (keysToDelete.length > 0) {
      await this.redisClient.del(...keysToDelete);
    }
  }

  getApp() {
    return this.app.app;
  }

  getRedisClient() {
    return this.redisClient;
  }

  getConnection(): DataSource {
    return this.connection;
  }

  initApp(): void {
    const userRepository = this.connection.getRepository<User>(User);
    const channelRepository = this.connection.getRepository<Channel>(Channel);
    const messageRepository = this.connection.getRepository<Message>(Message);
    const directMessageRepository = this.connection.getRepository<
      DirectMessage
    >(DirectMessage);
    const workspaceRepository = this.connection.getRepository<Workspace>(
      Workspace
    );
    const redisService = new RedisService(this.redisClient);

    this.app = new App(
      [
        new AuthenticationController(new UserService(userRepository)),
        new ChannelController(
          new ChannelService(channelRepository),
          redisService,
          new UserService(userRepository),
          new WorkspaceService(workspaceRepository)
        ),
        new DirectMessageController(
          new DirectMessageService(directMessageRepository),
          redisService,
          new UserService(userRepository)
        ),
        new MessageController(
          new ChannelService(channelRepository),
          new MessageService(messageRepository),
          redisService,
          new UserService(userRepository)
        ),
        new WorkspaceController(
          redisService,
          new UserService(userRepository),
          new WorkspaceService(workspaceRepository)
        ),
      ],
      this.redisClient
    );
  }

  setupEntitiesForComparison(entityType: string, entities: Entity[]): Entity[] {
    const entitiesToReturn: Entity[] = [];

    if (entityType === 'users') {
      entities.forEach((user: any) => {
        const userCopy = { ...user };
        delete userCopy.hashPassword;
        delete userCopy.password;
        // change 'createdAt', and 'updatedAt' from to string
        (userCopy as any).createdAt = userCopy.createdAt.toISOString();
        (userCopy as any).updatedAt = userCopy.updatedAt.toISOString();

        entitiesToReturn.push(userCopy);
      });
    } else if (entityType === 'channels:dates') {
      entities.forEach((channel: any) => {
        const channelCopy = { ...channel };
        delete (channelCopy as any).id;
        delete (channelCopy as any).createdAt;
        delete (channelCopy as any).updatedAt;

        entitiesToReturn.push(channelCopy);
      });
    } else if (entityType === 'channels:members') {
      entities.forEach((channel: any) => {
        const channelCopy = { ...channel };

        channelCopy.channel = channelCopy.id;
        channelCopy.createdAt = channelCopy.createdAt.toISOString();
        channelCopy.updatedAt = channelCopy.updatedAt.toISOString();
        channelCopy.workspaceId = channelCopy.workspace;

        delete (channelCopy as any).members;
        delete channelCopy.workspace;

        entitiesToReturn.push(channelCopy);
      });
    } else if (entityType === 'messages') {
      entities.forEach((message: any) => {
        const messageCopy = { ...message };

        messageCopy.createdAt = messageCopy.createdAt.toISOString();
        messageCopy.updatedAt = messageCopy.updatedAt.toISOString();

        delete (messageCopy as any).channel;

        entitiesToReturn.push(messageCopy);
      });
    }
    return entitiesToReturn;
  }
}
export default TestUtils;

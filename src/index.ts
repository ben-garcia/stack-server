import 'reflect-metadata';

import App from './App';
import {
  AuthenticationController,
  ChannelController,
  DirectMessageController,
  MessageController,
  WorkspaceController,
} from './controllers';
import { Channel, DirectMessage, Message, User, Workspace } from './entity';
import { closeRedisClient, getRedisClient } from './middlewares/redis';
import {
  ChannelService,
  DirectMessageService,
  MessageService,
  RedisService,
  UserService,
  WorkspaceService,
} from './services';
import {
  createTypeormConnection,
  AppDataSource,
} from './utils/createTypeormConnection';

(async () => {
  try {
    await createTypeormConnection(); //
    // eslint-disable-next-line no-console
    console.log('Database connection established.');
  } catch (error) {
    // eslint-disable-next-line no-console
    console.log('Error while connecting to the database: ', error);
  }

  const redisClient = getRedisClient();

  const app = new App(
    [
      new AuthenticationController(
        new UserService(AppDataSource.getRepository<User>(User))
      ),
      new ChannelController(
        new ChannelService(AppDataSource.getRepository<Channel>(Channel)),
        new RedisService(redisClient),
        new UserService(AppDataSource.getRepository<User>(User)),
        new WorkspaceService(AppDataSource.getRepository<Workspace>(Workspace))
      ),
      new DirectMessageController(
        new DirectMessageService(
          AppDataSource.getRepository<DirectMessage>(DirectMessage)
        ),
        new RedisService(redisClient),
        new UserService(AppDataSource.getRepository<User>(User))
      ),
      new MessageController(
        new ChannelService(AppDataSource.getRepository<Channel>(Channel)),
        new MessageService(AppDataSource.getRepository<Message>(Message)),
        new RedisService(redisClient),
        new UserService(AppDataSource.getRepository<User>(User))
      ),
      new WorkspaceController(
        new RedisService(redisClient),
        new UserService(AppDataSource.getRepository<User>(User)),
        new WorkspaceService(AppDataSource.getRepository<Workspace>(Workspace))
      ),
    ],
    redisClient
  );

  app.listen();

  const shutdown = async () => {
    await closeRedisClient();

    if (AppDataSource.isInitialized) {
      AppDataSource.destroy();
    }
    process.exit(0);
  };

  // safey cleanup when
  // Ctrl-C is pressed.
  process.on('SIGINT', shutdown);
  // kill command
  process.on('SIGTERM', shutdown);
})();

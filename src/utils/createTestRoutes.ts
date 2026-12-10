import { Application, Request, Response } from 'express';

import { Channel, DirectMessage, Message, User, Workspace } from '../entity';
import { AppDataSource } from './createTypeormConnection';

/**
 * Creates routes to add a resource and a route to clear the db.
 *
 * Used for e2e testing
 *
 */
const addTestRoutes = (app: Application) => {
  app.post('/tests/channels', async (req: Request, res: Response) => {
    const channel = await (
      AppDataSource.getRepository<Channel>(Channel).create(req.body) as any
    ).save();
    res.json(channel);
  });

  app.post('/tests/direct-messages', async (req: Request, res: Response) => {
    const directMessage = await (
      AppDataSource.getRepository<DirectMessage>(DirectMessage).create(
        req.body
      ) as any
    ).save();
    res.json(directMessage);
  });

  app.post('/tests/messages', async (req: Request, res: Response) => {
    const message = await (
      AppDataSource.getRepository<Message>(Message).create(req.body) as any
    ).save();
    res.json(message);
  });

  app.post('/tests/users', async (req: Request, res: Response) => {
    const user = await (
      AppDataSource.getRepository<User>(User).create(req.body) as any
    ).save();
    res.json(user);
  });

  app.post('/tests/workspaces', async (req: Request, res: Response) => {
    const workspace = await (
      AppDataSource.getRepository<Workspace>(Workspace).create(req.body) as any
    ).save();
    res.json(workspace);
  });

  app.post('/tests/clear', async (_: Request, res: Response) => {
    await AppDataSource.getRepository<Message>(Message).query(
      'DELETE FROM messages'
    );
    await AppDataSource.getRepository<DirectMessage>(DirectMessage).query(
      'DELETE FROM direct_messages'
    );
    await AppDataSource.getRepository<Channel>(Channel).query(
      'DELETE FROM channels'
    );
    await AppDataSource.getRepository<Channel>(Channel).query(
      'DELETE FROM user_workspaces'
    );
    await AppDataSource.getRepository<Workspace>(Workspace).query(
      'DELETE FROM workspaces'
    );
    await AppDataSource.getRepository<User>(User).query('DELETE FROM users');

    res.json({ message: 'tables dropped' });
  });
};

export default addTestRoutes;

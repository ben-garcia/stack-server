import Joi, { ObjectSchema } from '@hapi/joi';
import express, { Request, Response, Router } from 'express';

import { User } from '../../entity';
import {
  checkForTestAccounts,
  checkRedis,
  checkUserSession,
} from '../../middlewares';
import { RedisService, UserService, WorkspaceService } from '../../services';
import { Controller } from '../types';

class WorkspaceController implements Controller {
  public path: string;
  public redisService: RedisService;
  public router: Router;
  public schema: ObjectSchema;
  public userService: UserService;
  public workspaceService: WorkspaceService;

  constructor(
    redisService: RedisService,
    userService: UserService,
    workspaceService: WorkspaceService
  ) {
    this.path = '/workspaces';
    this.redisService = redisService;
    this.router = express.Router();
    this.schema = Joi.object({
      name: Joi.string().trim().required(),
      owner: Joi.number(),
    });
    this.userService = userService;
    this.workspaceService = workspaceService;

    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.router.get('/', checkUserSession, checkRedis, this.getUserWorkspaces);
    this.router.get(
      '/:workspaceId',
      checkUserSession,
      checkRedis,
      this.getWorkspaceTeammates
    );
    this.router.post(
      '/',
      checkUserSession,
      checkForTestAccounts,
      this.createWorkspace
    );
    this.router.put(
      '/:workspaceId',
      checkUserSession,
      checkForTestAccounts,
      this.updateWorkspace
    );
  }

  public getUserWorkspaces = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const { userId, username } = req.session as any;
      // all workspaces that a user is a member
      // which are those that the user has created or have been invited to
      const workspaces = await this.workspaceService.getUserWorkspacesById(
        userId as string
      );

      // make sure that the user has at least 1 workspace
      if (workspaces.length > 0) {
        // save to Redis with a 1 hour expiration
        this.redisService.saveKey(
          `user:${userId}-${username}:workspaces`,
          workspaces
        );
      }

      res.status(200).json({ workspaces });
    } catch (e) {
      res.json({ error: e });
    }
  };

  public getWorkspaceTeammates = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const { workspaceId } = req.params;
      // find the workspace in the db
      const workspace = await this.workspaceService.getWorkspaceById(
        Number(workspaceId)
      );
      const teammates: { id: number; username: string }[] = [];

      workspace?.teammates.forEach(m => {
        teammates.push({ id: m.id, username: m.username });
      });

      if (teammates.length > 0) {
        // having passed userSession middleware
        const { userId, username } = req.session as any;
        // save to Redis with a 1 hour expiration
        this.redisService.saveKey(
          `user:${userId}-${username}:teammates`,
          teammates
        );
      }

      res.status(200).json({
        message: 'Workspace teammates found',
        teammates,
      });
    } catch (e) {
      res.json({ error: e });
    }
  };

  public createWorkspace = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      // verify that the workspace being created matches schema.
      const validatedWorkspace = await this.schema.validateAsync(req.body);
      const user = await this.userService.getById(validatedWorkspace.owner);
      let workspace;
      const { userId, username } = req.session as any;

      if (user) {
        // if no errors then add the record
        workspace = await this.workspaceService.create({
          name: validatedWorkspace.name,
          owner: user,
          teammates: [user],
        });

        // remove the user before sending it
        delete (workspace as any).owner;
        delete (workspace as any).teammates;

        // Having added a another workspace, delete workspaces from Redis
        // which will cause the server to qeury the db for the updated list
        this.redisService.deleteKey(`user:${userId}-${username}:workspaces`);

        res.status(201).json({ message: 'Workspace Created', workspace });
      } else {
        res.status(404).json({ error: 'No user exists with that id' });
      }
    } catch (e) {
      res.status(409).json({ error: (e as Error).message });
    }
  };

  public updateWorkspace = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const { userId, username } = req.session as {
        userId: string;
        username: string;
      };
      const { workspaceId } = req.params;

      const workspace = await this.workspaceService.getWorkspaceById(
        Number(workspaceId)
      );

      // get the usernames passed in the request body
      let usernames = req.body as string[];

      // Prevent adding test accounts as teammates.
      usernames = usernames.filter(
        (u: string) => u !== 'stackguest' && u !== 'stacktestuser'
      );

      // No valid usernames
      if (usernames.length === 0) {
        res.status(403).json({ error: 'Cannot add a testing account' });
        return;
      }

      // Wait for every lookup to finish.
      // Fixes race condition, the issue where response is sent without finishing username lookups,
      // when using forEach method.
      const results = await Promise.all(
        // Query the database for a user that matches 'username'.
        usernames.map(async requestedUsername => ({
          requestedUsername,
          user: await this.userService.getByUsername(requestedUsername),
        }))
      );

      const teammates: User[] = [];
      const invalidUsernames: string[] = [];

      for (const { requestedUsername, user } of results) {
        if (user) {
          // Copy the user so deleting the password doesn't mutate the entity.
          const teammate = { ...user } as User;
          // Don't send user's password to the client
          delete (teammate as any).password;
          teammates.push(teammate);
        } else {
          invalidUsernames.push(requestedUsername);
        }
      }

      // Only invalid usernames were supplied.
      if (invalidUsernames.length > 0 && teammates.length === 0) {
        res.status(400).json({
          message: 'Username/s not found.',
          invalidUsernames,
        });
        return;
      }

      // All usernames were valid.
      if (teammates.length > 0 && invalidUsernames.length === 0 && workspace) {
        workspace.teammates = [...workspace.teammates, ...teammates];
        await workspace.save();

        this.redisService.deleteKey(`user:${userId}-${username}:teammates`);

        res.status(200).json({
          message: 'Member/s Added',
          teammates,
        });
        return;
      }

      if (workspace) {
        // Update the workspace entity.
        workspace.teammates = [...workspace.teammates, ...teammates];
        await workspace.save();
      }

      res.status(200).json({ teammates, invalidUsernames });
    } catch (e) {
      res.status(409).json({ error: e });
    }
  };
}

export default WorkspaceController;

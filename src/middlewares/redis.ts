import Redis from 'ioredis';
import { Request, Response, NextFunction } from 'express';

// Single instance used thorughout the app.
let client: Redis | null = null;

function createRedisInstance(): Redis {
  let instance: Redis;

  if (process.env.NODE_ENV === 'test') {
    // Launch a new Redis instance for testing purposes.
    if (process.env.REDIS_TEST_URL) {
      instance = new Redis(process.env.REDIS_TEST_URL);
    } else {
      instance = new Redis({
        host: '127.0.0.1',
        port: Number(process.env.REDIS_PORT) || 6380,
        db: Number(process.env.REDIS_DB) || 0,
      });
    }
  } else if (
    (process.env.REDIS_TLS_URL || process.env.REDIS_URL) &&
    process.env.NODE_ENV === 'production'
  ) {
    const redisUrl = process.env.REDIS_TLS_URL || process.env.REDIS_URL;

    instance = new Redis(redisUrl as any, {
      tls: {
        rejectUnauthorized: false,
      },
    });
  } else {
    // Launch default Redis instance in development.
    instance = new Redis({
      host: '127.0.0.1',
      port: Number(process.env.REDIS_PORT) || 6379,
      db: Number(process.env.REDIS_DB) || 0,
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    instance.on('ready', () => {
      const port = instance.options.port ?? 6379;
      // eslint-disable-next-line no-console
      console.log(`Redis connection established on port ${port}.`);
    });
  }

  instance.on('error', err => {
    // eslint-disable-next-line no-console
    console.log('Redis connection error: ', err);
  });

  return instance;
}

export function getRedisClient(): Redis {
  if (!client) {
    client = createRedisInstance();
  }
  return client;
}

export async function closeRedisClient(): Promise<void> {
  if (!client) return; // connection is not open

  const currentClient = client;
  client = null;

  if (currentClient.status !== 'end') {
    try {
      // close the connection
      await currentClient.quit();
    } catch {
      currentClient.disconnect();
    }
  }
}

/**
 * Checks if the request resource is stored in Redis
 */
export default function checkRedis(
  req: Request,
  res: Response,
  next: NextFunction
) {
  // requested resource
  const resourceName = req.baseUrl.split('/')[2];
  // having passed the userSession middleware
  const { userId, username } = req.session as any;
  const { params } = req;
  const redisKey = `user:${userId}-${username}:${resourceName}`;

  const redisClient = getRedisClient();

  redisClient.exists(redisKey, (err, result) => {
    // check for an error
    if (err) {
      // eslint-disable-next-line
      console.log('err inside client.exists: ', err);
    }
    if (result && !params) {
      redisClient.get(redisKey, (error, resource) => {
        if (error) {
          // eslint-disable-next-line
          console.log('err inside client.get: ', error);
        }
        // when the resource exists in Redis then
        // return it to the client without the need
        // to query the db
        res
          .status(200)
          .json({ [`${resourceName}`]: JSON.parse(resource as string) });
      });
    } else {
      // for when the resource inn't in Redis then
      // move the chain forward
      next();
    }
  });
}

import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { KconDatabase } from './db/database.js';
import { DEFAULT_REFERENCE_NOW } from './db/seed.js';
import { createUehProvider, type UehProvider } from './providers/ueh/index.js';
import { createActivityRoutes } from './routes/activityRoutes.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createCalendarRoutes } from './routes/calendarRoutes.js';
import { createDocsRoutes } from './routes/docsRoutes.js';
import { createDrlRoutes } from './routes/drlRoutes.js';
import { createNotificationRoutes } from './routes/notificationRoutes.js';
import { createSseRoutes } from './routes/sseRoutes.js';
import { createStateRoutes } from './routes/stateRoutes.js';
import { createUehRoutes } from './routes/uehRoutes.js';
import { KconService } from './services/kconService.js';
import { AppError } from './services/validation.js';
import { SseBroker } from './sse/sseBroker.js';

export interface CreateAppOptions {
  dbPath?: string;
  port?: number;
  referenceNow?: string;
  heartbeatIntervalMs?: number;
  uehProvider?: UehProvider;
}

export interface KconAppContext {
  app: express.Express;
  db: KconDatabase;
  service: KconService;
  sseBroker: SseBroker;
  close: () => void;
}

export function createApp(options: CreateAppOptions = {}): KconAppContext {
  const port = options.port ?? Number(process.env.PORT || 4000);
  const dbPath = options.dbPath ?? process.env.KCON_DB_PATH ?? ':memory:';
  const referenceNow =
    options.referenceNow ?? process.env.KCON_REFERENCE_NOW ?? DEFAULT_REFERENCE_NOW;

  const db = new KconDatabase(dbPath, referenceNow);
  const sseBroker = new SseBroker(options.heartbeatIntervalMs ?? 25_000);
  const uehProvider = options.uehProvider ?? createUehProvider(process.env);
  const service = new KconService(db, sseBroker, uehProvider);

  const app = express();
  app.use(
    cors({
      origin: true,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      ok: true,
      service: 'kcon-backend',
      docs: '/api/docs',
      openapi: '/api/openapi.json',
      health: '/api/health',
    });
  });

  app.use('/api', createStateRoutes(service, port));
  app.use('/api', createDocsRoutes(service, port));
  app.use('/api/auth', createAuthRoutes(service));
  app.use('/api/ueh', createUehRoutes(service));
  app.use('/api/activities', createActivityRoutes(service));
  app.use('/api/drl', createDrlRoutes(service));
  app.use('/api/calendar', createCalendarRoutes(service));
  app.use('/api/notifications', createNotificationRoutes(service));
  app.use('/api/events', createSseRoutes(sseBroker));

  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Endpoint không tồn tại.',
      },
    });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: {
          code: err.code,
          message: err.message,
        },
      });
      return;
    }

    if (err instanceof SyntaxError && 'status' in err) {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Dữ liệu JSON gửi lên không hợp lệ.',
        },
      });
      return;
    }

    const msg = err instanceof Error ? err.message : 'Lỗi máy chủ nội bộ.';
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: msg,
      },
    });
  });

  return {
    app,
    db,
    service,
    sseBroker,
    close: () => {
      sseBroker.closeAll();
      db.close();
    },
  };
}

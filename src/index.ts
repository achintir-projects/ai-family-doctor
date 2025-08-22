import express from 'express';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import authRouter from './routes.auth.js';
import membersRouter from './routes.household.js';
import consultsRouter from './routes.consultations.js';
import aiRouter from './routes.ai.js';
import uploadsRouter from './routes.uploads.js';
import clinicianRouter from './routes.clinician.js';
import { PORT } from './config.js';
import fs from 'fs';
import { auditLogger } from './audit.js';
import { aiLimiter, uploadsLimiter } from './ratelimit.js';
import cors from 'cors';

const app = express();
app.use(express.json({ limit: '10mb' }));
const allowAll = process.env.CORS_ALLOW_ALL === 'true';
const origins = (process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || 'http://localhost:4000')
  .split(',')
  .map(s => s.trim());
const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    if (allowAll) return callback(null, true);
    if (!origin) return callback(null, true);
    if (origins.includes(origin)) return callback(null, true);
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization'],
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(auditLogger);

// Static landing page for quick manual testing
app.use(express.static(path.resolve('public')));

// Swagger UI and OpenAPI JSON
const openapiPath = path.resolve('openapi.json');
app.get('/openapi.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  const spec = fs.readFileSync(openapiPath, 'utf8');
  res.send(spec);
});
app.use('/docs', swaggerUi.serve, swaggerUi.setup(undefined, { swaggerUrl: '/openapi.json' }));

app.get('/health', (_req, res) => res.json({ ok: true }));
app.use(authRouter);
app.use(membersRouter);
app.use(consultsRouter);
app.use(uploadsLimiter, uploadsRouter);
app.use('/ai', aiLimiter);
app.use(aiRouter);
app.use(clinicianRouter);

app.use((err: any, _req: any, res: any, _next: any) => {
  console.error(err);
  res.status(500).json({ error: 'internal_error' });
});

async function listenWithFallback(startPort: number, retries = 10) {
  let port = startPort;
  for (let i = 0; i <= retries; i++) {
    try {
      await new Promise<void>((resolve, reject) => {
        const server = app.listen(port, () => {
          console.log(`API listening on http://localhost:${port}`);
          resolve();
        });
        server.on('error', (err: any) => {
          server.close?.();
          reject(err);
        });
      });
      return; // success
    } catch (e: any) {
      if (e && e.code === 'EADDRINUSE') {
        port += 1; // try next port
        continue;
      }
      throw e;
    }
  }
  console.error(`Failed to bind to any port from ${startPort} to ${port}`);
  process.exit(1);
}

if (process.env.NODE_ENV !== 'test') {
  listenWithFallback(PORT).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

export default app;

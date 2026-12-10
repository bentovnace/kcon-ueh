import { Router } from 'express';
import { buildOpenApiSpec } from '../docs/openApiSpec.js';
import type { KconService } from '../services/kconService.js';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createDocsRoutes(service: KconService, port: number): Router {
  const router = Router();

  router.get('/openapi.json', (_req, res) => {
    res.json(buildOpenApiSpec(port));
  });

  router.get('/docs', (_req, res) => {
    const spec = buildOpenApiSpec(port);
    const status = service.getUehProviderStatus();
    const paths = spec.paths as Record<string, Record<string, { summary?: string; tags?: string[] }>>;

    const rowsHtml = Object.entries(paths)
      .flatMap(([routePath, methods]) =>
        Object.entries(methods).map(([method, meta]) => {
          const upper = method.toUpperCase();
          const tag = (meta.tags && meta.tags[0]) || 'General';
          return `
            <tr>
              <td><span class="method m-${escapeHtml(method)}">${escapeHtml(upper)}</span></td>
              <td><code>${escapeHtml(routePath)}</code></td>
              <td><span class="tag">${escapeHtml(tag)}</span></td>
              <td>${escapeHtml(meta.summary || '')}</td>
            </tr>
          `;
        }),
      )
      .join('');

    const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>KCON UEH · API Catalog &amp; OpenAPI 3.1</title>
  <style>
    :root {
      --bg: #f6f7f9;
      --card: #ffffff;
      --ink: #111827;
      --muted: #6b7280;
      --brand: #f26c38;
      --line: #e5e7eb;
      --ok: #1b8a55;
      --warn: #b45309;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Be Vietnam Pro', system-ui, -apple-system, sans-serif;
      background: var(--bg);
      color: var(--ink);
      padding: 28px 20px 48px;
    }
    .wrap { max-width: 1080px; margin: 0 auto; display: grid; gap: 18px; }
    .card {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 20px;
      padding: 20px 24px;
      box-shadow: 0 8px 24px rgba(17, 24, 39, 0.05);
    }
    .head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
    h1 { margin: 0 0 6px; font-size: 22px; }
    p { margin: 0; color: var(--muted); font-size: 14px; line-height: 1.5; }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      border: 1px solid var(--line);
      background: #fff;
      text-decoration: none;
      color: var(--ink);
    }
    .pill.brand { background: var(--brand); color: #fff; border-color: var(--brand); }
    .pill.ok { color: var(--ok); background: rgba(27, 138, 85, 0.08); border-color: rgba(27, 138, 85, 0.25); }
    .pill.warn { color: var(--warn); background: rgba(180, 83, 9, 0.08); border-color: rgba(180, 83, 9, 0.25); }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; margin-top: 14px; }
    .stat { border: 1px solid var(--line); border-radius: 14px; padding: 12px 14px; background: #fafafa; }
    .stat small { display: block; color: var(--muted); font-size: 11.5px; margin-bottom: 4px; }
    .stat b { font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13.5px; }
    th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--line); vertical-align: middle; }
    th { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.03em; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; color: #1f2937; }
    .method {
      display: inline-block; min-width: 62px; text-align: center;
      padding: 3px 8px; border-radius: 8px; font-weight: 700; font-size: 11px; color: #fff;
    }
    .m-get { background: #2563eb; }
    .m-post { background: #16a34a; }
    .m-patch { background: #d97706; }
    .m-delete { background: #dc2626; }
    .tag {
      display: inline-block; padding: 2px 8px; border-radius: 999px;
      background: #f3f4f6; color: #374151; font-size: 11.5px; font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <section class="card">
      <div class="head">
        <div>
          <h1>KCON UEH · API Catalog</h1>
          <p>Đặc tả REST API, SSE Realtime và UehProvider Adapter cho hệ sinh thái KCON (Port ${port}).</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a class="pill brand" href="/api/openapi.json">OpenAPI 3.1 JSON</a>
          <a class="pill" href="/api/ueh/provider">UehProvider JSON</a>
          <a class="pill" href="/api/health">Health</a>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="head">
        <div>
          <h2 style="margin:0 0 4px;font-size:17px;">Trạng thái UehProvider Adapter</h2>
          <p>${escapeHtml(status.diagnostics)}</p>
        </div>
        <span class="pill ${status.ready ? 'ok' : 'warn'}">${status.ready ? 'Sẵn sàng' : 'Chờ cấu hình'} · ${escapeHtml(status.mode)}</span>
      </div>
      <div class="grid">
        <div class="stat"><small>Tên miền được phép</small><b>${escapeHtml(status.allowedDomains.join(', '))}</b></div>
        <div class="stat"><small>Google OIDC</small><b>${status.googleOidcConfigured ? 'Strict aud đã bật' : 'Workspace domain check'}</b></div>
        <div class="stat"><small>Nhập lịch .ics</small><b>${status.capabilities.icsTimetableImport ? 'RFC 5545 Sẵn sàng' : 'Chưa kích hoạt'}</b></div>
        <div class="stat"><small>Official UEH API</small><b>${status.officialApiConfigured ? 'Đã cấu hình' : 'Chưa cấu hình'}</b></div>
      </div>
    </section>

    <section class="card">
      <h2 style="margin:0 0 8px;font-size:17px;">Danh mục Endpoint KCON</h2>
      <table>
        <thead>
          <tr>
            <th>Method</th>
            <th>Endpoint</th>
            <th>Nhóm</th>
            <th>Mô tả</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </section>
  </div>
</body>
</html>`;

    res.type('html').send(html);
  });

  return router;
}

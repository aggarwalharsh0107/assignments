const http = require('http');
const os = require('os');

const PORT = Number(process.env.PORT) || 3000;
const HOST = 'localhost';

// Helper to apply common custom headers using res.setHeader()
function setCommonHeaders(res, req) {
  res.setHeader('X-Powered-By', 'Node.js-HTTP-Module');
  res.setHeader('X-Assignment', 'Assignment-3-Static-Header-Server');
  res.setHeader('X-Request-Method', req.method);
  res.setHeader('X-Response-Timestamp', new Date().toISOString());
}

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`);
  const pathname = parsedUrl.pathname;

  setCommonHeaders(res, req);

  // GET / -> Plain text greeting (200 OK)
  if (req.method === 'GET' && pathname === '/') {
    res.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
      'X-Custom-Header': 'PlainText-Greeting'
    });
    res.end(
      'Welcome to the Node.js Static File & Custom Header Server!\n' +
        'Try visiting /about (HTML), /info (JSON), or sending POST /message (201 Created).\n'
    );
    return;
  }

  // GET /about -> Simple HTML page with custom headers (200 OK)
  if (req.method === 'GET' && pathname === '/about') {
    const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>About — Node.js HTTP Server</title>
    <style>
      body {
        font-family: system-ui, -apple-system, sans-serif;
        max-width: 720px;
        margin: 48px auto;
        padding: 0 20px;
        line-height: 1.6;
        color: #1f2937;
        background: #f8fafc;
      }
      .card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 28px;
        box-shadow: 0 8px 20px rgba(15, 23, 42, 0.05);
      }
      h1 { margin-top: 0; color: #0f172a; }
      code {
        background: #f1f5f9;
        padding: 2px 6px;
        border-radius: 6px;
        font-size: 0.92em;
      }
      ul { padding-left: 20px; }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>About This Server</h1>
      <p>
        This page is served directly using Node.js's built-in
        <code>http.createServer()</code> API with no external frameworks.
      </p>
      <h2>Available Routes</h2>
      <ul>
        <li><code>GET /</code> — Plain text greeting (HTTP 200)</li>
        <li><code>GET /about</code> — This HTML page with custom headers (HTTP 200)</li>
        <li><code>GET /info</code> — Server and request metadata in JSON (HTTP 200)</li>
        <li><code>POST /message</code> — Accepts JSON/text payload and responds with HTTP 201</li>
        <li><code>ANY /*</code> — Error response for unknown routes (HTTP 404)</li>
      </ul>
    </main>
  </body>
</html>`;

    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=120',
      'X-Custom-Header': 'HTML-About-Page'
    });
    res.end(html);
    return;
  }

  // GET /info -> Server & request metadata in JSON (200 OK)
  if (req.method === 'GET' && pathname === '/info') {
    const metadata = {
      status: 200,
      server: {
        runtime: `Node.js ${process.version}`,
        platform: os.platform(),
        architecture: os.arch(),
        hostname: os.hostname(),
        uptimeSeconds: Number(process.uptime().toFixed(2)),
        port: PORT
      },
      request: {
        method: req.method,
        url: req.url,
        httpVersion: req.httpVersion,
        userAgent: req.headers['user-agent'] || 'Unknown',
        accept: req.headers.accept || '*/*',
        timestamp: new Date().toISOString()
      }
    };

    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Custom-Header': 'JSON-Metadata'
    });
    res.end(JSON.stringify(metadata, null, 2));
    return;
  }

  // POST /message -> Demonstrates 201 Created response status code
  if (req.method === 'POST' && pathname === '/message') {
    let rawBody = '';
    req.on('data', (chunk) => {
      rawBody += chunk.toString();
    });

    req.on('end', () => {
      let parsedBody = rawBody;
      try {
        parsedBody = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        // Keep plain text payload as-is when body is not JSON
      }

      const responsePayload = {
        status: 201,
        message: 'Resource created successfully.',
        received: parsedBody,
        createdAt: new Date().toISOString()
      };

      res.writeHead(201, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Custom-Header': 'Resource-Created'
      });
      res.end(JSON.stringify(responsePayload, null, 2));
    });
    return;
  }

  // ANY /* -> 404 Not Found
  const notFoundPayload = {
    status: 404,
    error: 'Not Found',
    message: `The requested route "${req.method} ${pathname}" does not exist on this server.`,
    availableRoutes: ['GET /', 'GET /about', 'GET /info', 'POST /message']
  };

  res.writeHead(404, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Custom-Header': 'Route-Not-Found'
  });
  res.end(JSON.stringify(notFoundPayload, null, 2));
});

server.listen(PORT, () => {
  console.log(`Static & Custom Header Server running at http://${HOST}:${PORT} (port ${PORT})`);
});

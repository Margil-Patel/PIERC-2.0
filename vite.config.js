import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import adminAuthHandler from './api/admin-auth.js';
import adminContentHandler from './api/admin-content.js';
import applicationsHandler from './api/applications.js';
import linkedinPostsHandler from './api/linkedin-posts.js';
import linkedinWebhookHandler from './api/linkedin-webhook.js';
import instagramPostsHandler from './api/instagram-posts.js';

function readJsonBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function adaptResponse(res) {
  return {
    setHeader: (k, v) => res.setHeader(k, v),
    status: (code) => {
      res.statusCode = code;
      return adaptResponse(res);
    },
    json: (payload) => {
      if (!res.getHeader('Content-Type')) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify(payload));
    },
    send: (body) => {
      res.end(body);
    },
  };
}

function localAdminApiPlugin() {
  return {
    name: 'pierc-local-admin-api',
    configureServer(server) {
      server.middlewares.use('/api/admin-auth', async (req, res) => {
        req.body = req.method === 'POST' ? await readJsonBody(req) : {};
        return adminAuthHandler(req, adaptResponse(res));
      });
      server.middlewares.use('/api/admin-content', async (req, res) => {
        req.body = req.method === 'PUT' ? await readJsonBody(req) : {};
        return adminContentHandler(req, adaptResponse(res));
      });
      server.middlewares.use('/api/applications', async (req, res) => {
        const url = new URL(req.url || '/', 'http://localhost');
        req.query = Object.fromEntries(url.searchParams.entries());
        req.body = ['POST', 'PATCH', 'DELETE'].includes(req.method) ? await readJsonBody(req) : {};
        return applicationsHandler(req, adaptResponse(res));
      });
      server.middlewares.use('/api/linkedin-posts', async (req, res) => {
        const url = new URL(req.url || '/', 'http://localhost');
        req.query = Object.fromEntries(url.searchParams.entries());
        req.body = req.method === 'POST' ? await readJsonBody(req) : {};
        return linkedinPostsHandler(req, adaptResponse(res));
      });
      server.middlewares.use('/api/linkedin-webhook', async (req, res) => {
        req.body = req.method === 'POST' ? await readJsonBody(req) : {};
        return linkedinWebhookHandler(req, adaptResponse(res));
      });
      server.middlewares.use('/api/instagram-posts', async (req, res) => {
        const url = new URL(req.url || '/', 'http://localhost');
        req.query = Object.fromEntries(url.searchParams.entries());
        req.body = req.method === 'POST' ? await readJsonBody(req) : {};
        return instagramPostsHandler(req, adaptResponse(res));
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localAdminApiPlugin()],
});

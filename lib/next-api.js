import handler from './handler.js';

const { handleApi } = handler;

export async function runApi(request) {
  try {
    const url = new URL(request.url);
    const bodyText = request.method === 'GET' || request.method === 'HEAD'
      ? ''
      : await request.text();
    const req = {
      method: request.method,
      url: request.url,
      headers: Object.fromEntries(request.headers.entries()),
      async *[Symbol.asyncIterator]() {
        if (bodyText) yield Buffer.from(bodyText, 'utf8');
      },
    };
    const result = await new Promise((resolve, reject) => {
      const res = {
        statusCode: 200,
        headers: {},
        setHeader(k, v) { this.headers[k] = v; },
        writeHead(status, headers) {
          this.statusCode = status;
          if (headers) Object.assign(this.headers, headers);
        },
        end(payload) {
          resolve({ status: this.statusCode, headers: this.headers, body: payload || '' });
        },
      };
      Promise.resolve(handleApi(req, res, url)).catch(reject);
    });
    return new Response(result.body, { status: result.status, headers: result.headers });
  } catch (err) {
    const status = err.status || (err.name === 'AmadeusError' ? err.status : 500);
    if (status >= 500) console.error('[next-api]', err);
    return Response.json({ error: err.message || 'Erreur interne du serveur' }, { status });
  }
}

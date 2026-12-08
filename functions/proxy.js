/**
 * Cloudflare Pages Function — proxy RSS
 * Rota: GET /proxy?url=<feed_url>
 *
 * Resolve o problema de CORS: o browser não pode buscar RSS diretamente,
 * então esta função intermediária faz a requisição server-side e devolve
 * o conteúdo com os headers corretos.
 */

const ALLOWED_PROTOCOLS = ['http:', 'https:'];

export async function onRequest(context) {
  const { request } = context;

  // Só aceita GET
  if (request.method !== 'GET') {
    return new Response('Method not allowed', { status: 405 });
  }

  const reqUrl = new URL(request.url);
  const targetUrl = reqUrl.searchParams.get('url');

  if (!targetUrl) {
    return json({ error: 'Missing url parameter' }, 400);
  }

  // Valida protocolo
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return json({ error: 'Invalid URL' }, 400);
  }

  if (!ALLOWED_PROTOCOLS.includes(parsed.protocol)) {
    return json({ error: 'Protocol not allowed' }, 400);
  }

  // Busca o feed
  try {
    const response = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; RadarNews/1.0; +https://radar.pages.dev)',
        'Accept': 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
      },
    });

    const body = await response.arrayBuffer();

    return new Response(body, {
      status: response.status,
      headers: {
        'Content-Type': response.headers.get('Content-Type') || 'application/xml; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=300', // cache 5 minutos
        'X-Proxy': 'radar-news',
      },
    });
  } catch (err) {
    return json({ error: 'Failed to fetch feed', detail: err.message }, 502);
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

/*
 * Cloudflare Pages Function: /api/aws
 * Devuelve el inventario en vivo de AWS que web-03 genera cada 30 s (aws-inventario.json)
 * consultando la API de EC2 con el rol del laboratorio. Destino fijo, solo lectura.
 */
export async function onRequestGet({ env }) {
  const destino = (env.AWS_INVENTARIO || 'http://44.195.226.182.sslip.io/aws-inventario.json') + '?t=' + Date.now();
  const salida = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  try {
    const r = await fetch(destino, { signal: AbortSignal.timeout(8000) });
    return new Response(await r.text(), { status: r.status, headers: salida });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'web-03 no responde (¿laboratorio apagado?)' }), { status: 502, headers: salida });
  }
}

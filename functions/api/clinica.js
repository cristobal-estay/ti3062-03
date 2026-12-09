/*
 * Cloudflare Pages Function: /api/clinica
 * El sistema se publica con HTTPS y la aplicación del caso responde por HTTP, por lo que el
 * navegador no puede consultarla directamente (contenido mixto). Esta función hace la consulta
 * del lado de Cloudflare a la API de solo lectura de web-03 y devuelve el JSON al sistema.
 * El destino es fijo (no es un proxy abierto). Variables opcionales del proyecto en Cloudflare:
 *   CLINICA_API  URL de la API (por defecto la Elastic IP de web-03 vía sslip.io)
 *   API_TOKEN    se envía en la cabecera X-Api-Token si está definida
 */
export async function onRequestGet({ env }) {
  const destino = env.CLINICA_API || 'http://44.195.226.182.sslip.io/api.php';
  const headers = { Accept: 'application/json' };
  if (env.API_TOKEN) headers['X-Api-Token'] = env.API_TOKEN;
  const salida = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  try {
    const r = await fetch(destino, { headers, signal: AbortSignal.timeout(8000) });
    return new Response(await r.text(), { status: r.status, headers: salida });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'web-03 no responde (¿laboratorio apagado?)' }), { status: 502, headers: salida });
  }
}

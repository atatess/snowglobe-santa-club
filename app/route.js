import html from '../lib/index-html.js'
export const dynamic = 'force-static'
export function GET() {
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } })
}

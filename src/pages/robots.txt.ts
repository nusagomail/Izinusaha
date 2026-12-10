import { getSiteUrl, isIndexable } from '../lib/site';
import { buildRobots } from '../lib/robots';

export function GET() {
  const site = getSiteUrl();
  return new Response(buildRobots(site, isIndexable(site)), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

import { isiLlms } from '../lib/llms';

export function GET() {
  return new Response(isiLlms(true), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

import { llmsText } from '@/lib/llms';
import { getCatalogue } from '@/lib/sanity';

/** GET /llms.txt — the short summary of the site for AI assistants, built from Studio (see lib/llms.ts). */
export async function GET() {
  return new Response(llmsText(await getCatalogue()), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

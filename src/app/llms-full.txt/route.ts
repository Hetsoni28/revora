import { llmsFullText } from '@/lib/llms';
import { getCatalogue } from '@/lib/sanity';

/** GET /llms-full.txt — the full text of the site for AI assistants, built from Studio (see lib/llms.ts). */
export async function GET() {
  return new Response(llmsFullText(await getCatalogue()), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

import type { APIRoute } from 'astro'

import { llmsTxt } from '../lib/agent-docs'

export const GET: APIRoute = () => new Response(llmsTxt())

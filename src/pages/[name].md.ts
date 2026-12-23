import type { APIRoute } from 'astro'

import { itemMarkdown, itemNames } from '../lib/agent-docs'

export const getStaticPaths = () =>
  itemNames.map((name) => ({ params: { name } }))

export const GET: APIRoute = ({ params }) =>
  new Response(itemMarkdown(params.name!))

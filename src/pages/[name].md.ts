import type { APIRoute } from 'astro'
import { items } from '../lib/registry'

export function getStaticPaths() {
  return items.map(({ name, doc }) => ({
    params: { name },
    props: { text: doc.text },
  }))
}

export const GET: APIRoute = ({ props }) =>
  new Response(props.text, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })

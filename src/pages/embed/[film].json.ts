import type { APIRoute } from 'astro'
import { films, type Film } from '../../lib/films'
import { registryUrl } from '../../lib/install'

export function getStaticPaths() {
  return Object.keys(films).map((film) => ({ params: { film } }))
}

export const GET: APIRoute = ({ params }) => {
  const film = params.film as Film
  const src = registryUrl + '/embed/' + film + '/'
  return Response.json({
    version: '1.0',
    type: 'video',
    title: films[film].headline,
    provider_name: 'Reatom Reusables',
    provider_url: registryUrl + '/',
    thumbnail_url: registryUrl + '/videos/' + film + '.jpg',
    thumbnail_width: 1920,
    thumbnail_height: 1080,
    width: 960,
    height: 540,
    html: `<iframe src="${src}" width="960" height="540" title="${films[film].title}" allowfullscreen></iframe>`,
  })
}

import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

const nextConfig: NextConfig = {
  // the museum's files (public/museum): the page, code and content cached for an hour, then served from cache while the
  // browser checks for a newer copy (a week). The big files (models, skies, images, sound, the three.js library and
  // the Draco decoder) change rarely: cached for a week, then served from cache while re-checked (30 days), so a return
  // visit downloads almost nothing. (The later rule wins for the files both match.)
  async headers() {
    return [
      { source: '/museum/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=604800' }] },
      {
        source: '/museum/:all*(\\.glb|\\.hdr|\\.jpg|\\.png|\\.webp|\\.mp3|\\.ogg|\\.wasm)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
      },
      { source: '/museum/vendor/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }] },
    ]
  },
  images: {
    localPatterns: [{ pathname: '/api/media/file/**' }, { pathname: '/brand/**' }],
    // YouTube video thumbnails for the Video Hall programme
    remotePatterns: [{ protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' }],
  },
}

export default withPayload(withNextIntl(nextConfig), { devBundleServerPackages: false })

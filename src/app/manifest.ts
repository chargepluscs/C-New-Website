import type { MetadataRoute } from 'next'

import { site } from '@/lib/site'

/** /manifest.webmanifest — install name, colours and icons (Android, "Add to home screen"). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.name} | Full Stack IT for SMEs`,
    short_name: site.name,
    description: 'Managed IT, networks, cybersecurity, surveillance, help desk and ERP for growing businesses in Egypt, Saudi Arabia and the UAE.',
    start_url: '/en',
    display: 'standalone',
    background_color: '#07140b',
    theme_color: '#07140b',
    icons: [
      { src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
      { src: '/apple-icon.png', type: 'image/png', sizes: '180x180' },
    ],
  }
}

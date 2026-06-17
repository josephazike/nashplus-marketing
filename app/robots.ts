import { headers } from 'next/headers'
import type { MetadataRoute } from 'next'

export const dynamic = 'force-dynamic'

export default async function robots(): Promise<MetadataRoute.Robots> {
  const headersList = await headers()
  const host = headersList.get('host') ?? ''
  const isVercelApp = host.endsWith('.vercel.app')
  // The LSO review subdomain is private — never crawlable. It does NOT end in
  // .vercel.app, so without this it would fall into the apex `allow` branch.
  const isLsoReview = host === 'lso.nashplus.dev'
  const noindexHost = isVercelApp || isLsoReview

  return {
    rules: {
      userAgent: '*',
      ...(noindexHost ? { disallow: '/' } : { allow: '/' }),
    },
    sitemap: 'https://nashplus.dev/sitemap.xml',
  }
}

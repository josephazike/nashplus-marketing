import type { MetadataRoute } from 'next'
import { getAllPostMeta } from '@/lib/blog'

const BASE = 'https://nashplus.dev'

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPostMeta()

  const postEntries: MetadataRoute.Sitemap = posts.map(post => ({
    url:              `${BASE}/blog/${post.slug}`,
    changeFrequency:  'monthly',
    priority:         0.8,
  }))

  return [
    { url: BASE,              changeFrequency: 'weekly',  priority: 1.0 },
    { url: `${BASE}/blog`,    changeFrequency: 'weekly',  priority: 0.9 },
    ...postEntries,
  ]
}

import { client } from '@/sanity/lib/client'
import { postBySlugQuery, type SanityPost } from '@/sanity/lib/queries'
import { brandedPhotoResponse } from '@/lib/og'

export const revalidate = 3600

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    const post: SanityPost | null = await client.fetch(postBySlugQuery, { slug })
    if (!post) return new Response(null, { status: 404 })

    const date = post.publishedAt
        ? new Date(post.publishedAt).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
              timeZone: 'UTC',
          })
        : null

    return brandedPhotoResponse({
        eyebrow: date ? `Claymores News · ${date}` : 'Claymores News',
        title: post.title,
        subtitle: post.excerpt ?? 'Orlando Rugby News & Match Reports',
    }, post.coverImageUrl)
}

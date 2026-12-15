import { client } from '@/sanity/lib/client'
import { coachBySlugQuery, type SanityCoach } from '@/sanity/lib/queries'
import { brandedPhotoResponse } from '@/lib/og'
import { features } from '@/lib/features'

export const revalidate = 3600

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
    if (!features.coaches) return new Response(null, { status: 404 })
    const { slug } = await params
    const coach: SanityCoach | null = await client.fetch(coachBySlugQuery, { slug })

    if (!coach) return new Response(null, { status: 404 })

    return brandedPhotoResponse({
        eyebrow: 'Claymores Coaching Staff',
        title: coach.name,
        subtitle: coach.role,
        accent: '#77c3ef',
    }, coach.imageUrl)
}

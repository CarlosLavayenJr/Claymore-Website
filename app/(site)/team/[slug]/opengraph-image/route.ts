import { getPlayerForSlug } from '@/lib/claymores-api'
import { type SanityPlayer } from '@/sanity/lib/queries'
import { brandedPhotoResponse } from '@/lib/og'

export const revalidate = 3600

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    const player: SanityPlayer | null = await getPlayerForSlug(slug)

    if (!player) return new Response(null, { status: 404 })

    const facts = [player.position, player.height, player.weight].filter(Boolean).join(' · ')

    return brandedPhotoResponse({
        eyebrow: 'Claymores Roster',
        title: player.name,
        subtitle: facts || 'Central Florida Claymores RFC',
        accent: '#77c3ef',
    }, player.imageUrl)
}

import { countries } from '@/lib/countries'
import { brandedPhotoResponse } from '@/lib/og'

export const revalidate = 3600

export async function GET(_request: Request, { params }: { params: Promise<{ country: string }> }) {
    const { country: slug } = await params
    const country = countries.find(item => item.slug === slug)
    if (!country) return new Response(null, { status: 404 })

    return brandedPhotoResponse({
        eyebrow: country.country,
        title: country.title,
        subtitle: country.intro,
    }, country.hero.url)
}

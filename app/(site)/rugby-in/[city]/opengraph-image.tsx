import { getCity } from '@/lib/cities'
import { brandedImageResponse, OG_CONTENT_TYPE, OG_SIZE } from '@/lib/og'
import { getPracticeSchedule } from '@/lib/practice-schedule'

export const alt = 'Rugby near you in Central Florida'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image({ params }: { params: Promise<{ city: string }> }) {
    const { city: citySlug } = await params
    const city = getCity(citySlug)
    const schedule = await getPracticeSchedule()

    if (!city) {
        return brandedImageResponse({
            eyebrow: 'Rugby in Central Florida',
            title: 'Rugby Near You',
            subtitle: 'Central Florida Claymores RFC — Orlando.',
        })
    }

    return brandedImageResponse({
        eyebrow: `Rugby in ${city.name}`,
        title: `Play Rugby Near ${city.name}`,
        subtitle: `Practice at ${schedule.venueName} in ${schedule.venueCity}.`,
        footerRight: `Practice every ${schedule.weekday}`,
    })
}

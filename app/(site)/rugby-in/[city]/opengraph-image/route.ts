import { getCity } from '@/lib/cities'
import { brandedImageResponse } from '@/lib/og'
import { getPracticeSchedule } from '@/lib/practice-schedule'

export const revalidate = 3600

export async function GET(_request: Request, { params }: { params: Promise<{ city: string }> }) {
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

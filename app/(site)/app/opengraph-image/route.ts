import { brandedImageResponse } from '@/lib/og'

export const revalidate = 3600

export function GET() {
    return brandedImageResponse({
        eyebrow: 'Claymores RFC for iPhone',
        title: 'Orlando rugby, in your pocket',
        subtitle: 'Fixtures, results, standings and practice details',
        footerRight: 'Free on the App Store',
    })
}

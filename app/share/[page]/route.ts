import { features } from '@/lib/features'
import { getStandingsIndex } from '@/lib/claymores-api'
import { internationalClubPhoto } from '@/lib/countries'
import { brandedPhotoResponse, type BrandedOGProps } from '@/lib/og'
import { getPracticeSchedule } from '@/lib/practice-schedule'

export const revalidate = 3600

const cards: Record<string, BrandedOGProps> = {
    about: { title: 'About the Claymores', subtitle: 'Orlando rugby since 2018 · Club history and coaches' },
    'about-orlando-rugby': { title: 'Orlando Rugby', subtitle: 'Central Florida Claymores RFC · USA Rugby Division 3' },
    blog: { title: 'Claymores News', subtitle: 'Match recaps, club news and season updates' },
    claymores: { title: 'Find your rugby family', subtitle: 'Players from around the world · One Orlando club' },
    coaches: { title: 'Coaches and Staff', subtitle: 'Meet the people building Orlando rugby' },
    contact: { title: 'Contact the Claymores', subtitle: 'Talk to the club about playing, sponsoring or getting involved' },
    donate: { title: 'Support the Claymores', subtitle: 'Help fund field rentals, referees and post-match socials' },
    faq: { title: 'Orlando Rugby FAQ', subtitle: 'Training, equipment and your first practice with the Claymores' },
    fixtures: { title: 'Fixtures and Schedule', subtitle: 'Kickoff times, practice and club events' },
    join: { title: 'Join Orlando Rugby', subtitle: 'No experience needed. Come to training with the Claymores.' },
    location: { title: 'Find Us in Orlando', subtitle: 'Practice times, venue and directions' },
    opponents: { title: 'Florida Rugby Opponents', subtitle: 'Teams and head-to-head records' },
    privacy: { title: 'Privacy Policy', subtitle: 'How the Claymores website and apps use information' },
    results: { title: 'Match Results', subtitle: 'Claymores scores and match history by season' },
    standings: { title: 'League Standings', subtitle: 'Florida Rugby Union standings by season' },
    team: { title: 'Meet the Claymores', subtitle: 'Forwards, backs and club staff · USA Rugby D3' },
}

const practicePages = new Set(['contact', 'faq', 'join', 'location'])

export async function GET(_request: Request, { params }: { params: Promise<{ page: string }> }) {
    const { page } = await params
    if (!Object.hasOwn(cards, page) || (page === 'coaches' && !features.coaches)) {
        return new Response(null, { status: 404 })
    }

    const card = { ...cards[page] }
    if (practicePages.has(page)) {
        const schedule = await getPracticeSchedule()
        card.footerRight = `${schedule.weekday}s · ${schedule.time}`
        if (page === 'location') card.subtitle = `${schedule.venueName} · ${schedule.venueAddress}`
    }
    if (page === 'standings') {
        const [latest] = await getStandingsIndex().catch(() => [])
        if (latest) {
            card.subtitle = `${latest.seasonLabel} · ${latest.divisionName ?? 'Florida Rugby Union'} · ${latest.teamCount} teams`
        }
    }

    return brandedPhotoResponse(card, page === 'claymores' ? internationalClubPhoto.url : undefined)
}

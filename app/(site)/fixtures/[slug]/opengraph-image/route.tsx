import { getFestivalForSlug, getMatchForSlug } from '@/lib/claymores-api'
import {
    formatMatchDateLong,
    claymoresScore,
    clubEventName,
    isClaymores,
    isClubEvent,
    matchOutcome,
    opponentOf,
} from '@/lib/seo'
import { brandedImageResponse, brandedPhotoResponse } from '@/lib/og'

export const revalidate = 3600

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    const match = await getMatchForSlug(slug)
    if (!match) {
        const event = await getFestivalForSlug(slug)
        if (!event) return new Response(null, { status: 404 })

        return brandedPhotoResponse({
            eyebrow: event.eventType === 'festival' ? 'Rugby Festival' : 'Claymores Club Event',
            title: event.title,
            subtitle: [formatMatchDateLong(event.startDate), event.time, event.venue ?? event.address]
                .filter(Boolean).join(' · '),
        }, event.iconUrl)
    }

    if (isClubEvent(match)) {
        return brandedImageResponse({
            eyebrow: `Claymores · ${formatMatchDateLong(match.date)}`,
            title: clubEventName(match).toUpperCase(),
            subtitle: match.venue ?? 'Central Florida Claymores club event',
        })
    }
    const opp = opponentOf(match)
    const outcome = matchOutcome(match)
    const home = isClaymores(match.homeTeam)
    const dateStr = formatMatchDateLong(match.date)

    const accent = outcome === 'win' ? '#77c3ef' : '#fd80b5'
    const badge =
        outcome === 'win'
            ? 'WIN'
            : outcome === 'loss'
            ? 'LOSS'
            : outcome === 'draw'
            ? 'DRAW'
            : outcome === 'cancelled'
            ? 'CANCELLED'
            : home
            ? 'HOME'
            : 'AWAY'

    const title = `Claymores ${home ? 'vs' : 'at'} ${opp}`
    const { ours, theirs } = claymoresScore(match)

    const score =
        match.status === 'played' ? (
            <div
                style={{
                    display: 'flex',
                    gap: 28,
                    fontSize: 68,
                    fontWeight: 900,
                    color: accent,
                    fontFamily: 'Geist',
                    letterSpacing: -2,
                }}
            >
                <span>{ours}</span>
                <span style={{ color: '#555' }}>–</span>
                <span>{theirs}</span>
            </div>
        ) : null

    return brandedImageResponse({
        eyebrow: `Claymores · ${dateStr}`,
        title,
        subtitle: match.status === 'upcoming'
            ? [match.kickoffTime, match.venue].filter(Boolean).join(' · ') || (match.competition ?? 'Florida Rugby Union')
            : match.competition ?? 'Florida Rugby Union',
        badge,
        accent,
        extra: score,
    })
}

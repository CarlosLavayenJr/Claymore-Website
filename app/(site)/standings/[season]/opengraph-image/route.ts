import { getLeagueStandings } from '@/lib/claymores-api'
import { brandedImageResponse } from '@/lib/og'
import { isClaymores, seasonLabel } from '@/lib/seo'

export const revalidate = 3600

export async function GET(_request: Request, { params }: { params: Promise<{ season: string }> }) {
    const { season } = await params
    if (!/^\d{4}$/.test(season)) return new Response(null, { status: 404 })
    const year = Number(season)
    const standings = await getLeagueStandings(`${year - 1}-${year}`).catch(() => null)
    const claymores = standings?.rows.find(row => isClaymores(row.teamName))

    return brandedImageResponse({
        eyebrow: standings?.divisionName ?? 'Florida Rugby Union',
        title: `${seasonLabel(year)} Standings`,
        subtitle: claymores
            ? `Claymores · ${claymores.won}W ${claymores.lost}L ${claymores.drawn}D · ${claymores.totalPoints} pts`
            : 'League table and Claymores match results',
        accent: '#77c3ef',
    })
}

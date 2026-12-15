import { getMatches, getPlayers, getTeams } from '@/lib/claymores-api'
import type { MetadataRoute } from 'next'
import { client } from '@/sanity/lib/client'
import {
    coachesQuery,
    postsQuery,
    type SanityCoach,
    type SanityMatch,
    type SanityPlayer,
    type SanityPost,
    type SanityTeam,
} from '@/sanity/lib/queries'
import { festivalsQuery, festivalSlug, withoutFestivalDuplicates } from '@/lib/festivals'
import type { SanityPractice } from '@/sanity/lib/queries'
import { matchSlug } from '@/lib/seo'
import { CITIES } from '@/lib/cities'
import { countries } from '@/lib/countries'
import { features } from '@/lib/features'

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.claymoresrfc.com'

/**
 * When each page's own copy last changed. Bump a date when you edit that page;
 * a deploy that doesn't touch the page must not move it, or Google learns to
 * ignore lastmod for the whole site.
 */
const PAGE_UPDATED = {
    join: '2026-12-15',
    aboutOrlandoRugby: '2026-12-15',
    about: '2026-12-15',
    location: '2026-12-15',
    faq: '2026-12-15',
    privacy: '2026-12-15',
    donate: '2026-12-15',
    app: '2026-12-15',
    contact: '2026-12-15',
    claymores: '2026-12-15',
    rugbyIn: '2026-12-15',
} as const

const day = (d: string) => new Date(`${d}T00:00:00Z`)

/** The newest _updatedAt in a list, or undefined so the entry has no lastmod rather than a made-up one. */
function newest(docs: { _updatedAt?: string }[]): Date | undefined {
    const times = docs.map(d => (d._updatedAt ? Date.parse(d._updatedAt) : NaN)).filter(Number.isFinite)
    return times.length ? new Date(Math.max(...times)) : undefined
}

const updatedAt = (d: { _updatedAt?: string }) => (d._updatedAt ? new Date(d._updatedAt) : undefined)

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [players, posts, matches, teams, coaches]: [
        SanityPlayer[],
        SanityPost[],
        SanityMatch[],
        SanityTeam[],
        SanityCoach[],
    ] = await Promise.all([
        getPlayers(),
        client.fetch(postsQuery),
        getMatches(),
        getTeams(),
        features.coaches
            ? client.fetch(coachesQuery).catch(() => [] as SanityCoach[])
            : Promise.resolve([] as SanityCoach[]),
    ])

    const festivals: SanityPractice[] = await client.fetch(festivalsQuery)
    const festivalEntries: MetadataRoute.Sitemap = festivals.map(event => ({
        url: `${baseUrl}/fixtures/${festivalSlug(event)}`,
        lastModified: new Date(event._updatedAt ?? event.startDate),
        changeFrequency: 'weekly',
        priority: 0.8,
    }))

    const playerEntries: MetadataRoute.Sitemap = players.map((p) => ({
        url: `${baseUrl}/team/${p.slug}`,
        lastModified: updatedAt(p),
        changeFrequency: 'monthly',
        priority: 0.6,
    }))

    const postEntries: MetadataRoute.Sitemap = posts.map((p) => ({
        url: `${baseUrl}/blog/${p.slug.current}`,
        lastModified: p._updatedAt ? new Date(p._updatedAt) : new Date(p.publishedAt),
        changeFrequency: 'monthly',
        priority: 0.7,
    }))

    const matchEntries: MetadataRoute.Sitemap = withoutFestivalDuplicates(matches, festivals).map((m) => ({
        url: `${baseUrl}/fixtures/${matchSlug(m)}`,
        lastModified: m._updatedAt ? new Date(m._updatedAt) : new Date(m.date),
        changeFrequency: m.status === 'upcoming' ? 'weekly' : 'monthly',
        priority: m.status === 'upcoming' ? 0.85 : 0.65,
    }))

    const seasons = Array.from(new Set(matches.map((m) => m.season))).sort((a, b) => b - a)
    const seasonEntries: MetadataRoute.Sitemap = seasons.map((s) => ({
        url: `${baseUrl}/standings/${s}`,
        lastModified: newest(matches.filter((m) => m.season === s)),
        changeFrequency: 'weekly',
        priority: 0.7,
    }))

    const opponentEntries: MetadataRoute.Sitemap = teams
        .filter((t) => t.slug && !/claymore/i.test(t.name))
        .map((t) => ({
            url: `${baseUrl}/opponents/${t.slug}`,
            lastModified: updatedAt(t),
            changeFrequency: 'monthly',
            priority: 0.55,
        }))

    const coachEntries: MetadataRoute.Sitemap = coaches.map((c) => ({
        url: `${baseUrl}/coaches/${c.slug}`,
        lastModified: updatedAt(c),
        changeFrequency: 'monthly',
        priority: 0.6,
    }))

    const cityEntries: MetadataRoute.Sitemap = CITIES.map((c) => ({
        url: `${baseUrl}/rugby-in/${c.slug}`,
        lastModified: day(PAGE_UPDATED.rugbyIn),
        changeFrequency: 'monthly',
        priority: 0.75,
    }))

    const coachesIndex: MetadataRoute.Sitemap = features.coaches
        ? [{ url: `${baseUrl}/coaches`, lastModified: newest(coaches), changeFrequency: 'monthly' as const, priority: 0.8 }]
        : []

    const matchesUpdated = newest(matches)
    const opponents = teams.filter((t) => t.slug && !/claymore/i.test(t.name))

    return [
        { url: baseUrl, lastModified: newest([...matches, ...posts]), changeFrequency: 'weekly', priority: 1 },
        { url: `${baseUrl}/join`, lastModified: day(PAGE_UPDATED.join), changeFrequency: 'monthly', priority: 0.95 },
        { url: `${baseUrl}/about-orlando-rugby`, lastModified: day(PAGE_UPDATED.aboutOrlandoRugby), changeFrequency: 'monthly', priority: 0.9 },
        { url: `${baseUrl}/fixtures`, lastModified: newest([...matches, ...festivals]), changeFrequency: 'weekly', priority: 0.9 },
        { url: `${baseUrl}/about`, lastModified: day(PAGE_UPDATED.about), changeFrequency: 'monthly', priority: 0.8 },
        { url: `${baseUrl}/team`, lastModified: newest(players), changeFrequency: 'weekly', priority: 0.8 },
        ...coachesIndex,
        { url: `${baseUrl}/opponents`, lastModified: newest([...opponents, ...matches]), changeFrequency: 'monthly', priority: 0.8 },
        { url: `${baseUrl}/results`, lastModified: matchesUpdated, changeFrequency: 'weekly', priority: 0.8 },
        { url: `${baseUrl}/standings`, lastModified: matchesUpdated, changeFrequency: 'weekly', priority: 0.85 },
        { url: `${baseUrl}/location`, lastModified: day(PAGE_UPDATED.location), changeFrequency: 'monthly', priority: 0.8 },
        { url: `${baseUrl}/blog`, lastModified: newest(posts), changeFrequency: 'weekly', priority: 0.75 },
        { url: `${baseUrl}/faq`, lastModified: day(PAGE_UPDATED.faq), changeFrequency: 'monthly', priority: 0.7 },
        { url: `${baseUrl}/privacy`, lastModified: day(PAGE_UPDATED.privacy), changeFrequency: 'yearly', priority: 0.2 },
        { url: `${baseUrl}/donate`, lastModified: day(PAGE_UPDATED.donate), changeFrequency: 'monthly', priority: 0.5 },
        { url: `${baseUrl}/app`, lastModified: day(PAGE_UPDATED.app), changeFrequency: 'monthly', priority: 0.6 },
        { url: `${baseUrl}/contact`, lastModified: day(PAGE_UPDATED.contact), changeFrequency: 'monthly', priority: 0.6 },
        { url: `${baseUrl}/claymores`, lastModified: day(PAGE_UPDATED.claymores), changeFrequency: 'monthly', priority: 0.7 },
        ...countries.map(({ slug }) => ({
            url: `${baseUrl}/claymores/${slug}`,
            lastModified: day(PAGE_UPDATED.claymores),
            changeFrequency: 'monthly' as const,
            priority: 0.65,
        })),
        ...cityEntries,
        ...seasonEntries,
        ...matchEntries,
        ...festivalEntries,
        ...opponentEntries,
        ...coachEntries,
        ...postEntries,
        ...playerEntries,
    ]
}

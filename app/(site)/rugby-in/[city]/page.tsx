import { pageTitle } from '@/lib/seo'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import JsonLd from '@/components/json-ld'
import Breadcrumbs from '@/components/breadcrumbs'
import { organizationSchema } from '@/lib/schema'
import { breadcrumbSchema } from '@/lib/seo'
import { CITIES, getCity } from '@/lib/cities'
import { socialMetadata } from '@/lib/og'
import { getPracticeSchedule } from '@/lib/practice-schedule'

export const dynamicParams = false

export function generateStaticParams() {
    return CITIES.map((c) => ({ city: c.slug }))
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ city: string }>
}): Promise<Metadata> {
    const { city } = await params
    const c = getCity(city)
    if (!c) return {}
    const title = `Rugby Near ${c.name}, FL | Central Florida Claymores RFC`
    const description = `Play club rugby near ${c.name} with the Central Florida Claymores RFC. Find the current practice location and directions. New players are welcome.`
    return {
        title: pageTitle(title),
        description,
        alternates: { canonical: `/rugby-in/${city}` },
        ...socialMetadata({
            title,
            description,
            url: `/rugby-in/${city}`,
        }),
    }
}

export default async function CityPage({ params }: { params: Promise<{ city: string }> }) {
    const { city } = await params
    const c = getCity(city)
    if (!c) notFound()
    const schedule = await getPracticeSchedule()
    const directions = new URL('https://www.google.com/maps/dir/')
    directions.search = new URLSearchParams({
        api: '1',
        origin: c.mapOrigin,
        destination: schedule.venueAddress,
        travelmode: 'driving',
    }).toString()

    return (
        <div className="container mx-auto px-4 py-12 max-w-3xl">
            <JsonLd data={organizationSchema} />
            <JsonLd
                data={breadcrumbSchema([
                    { name: 'Home', path: '/' },
                    { name: `Rugby in ${c.name}`, path: `/rugby-in/${city}` },
                ])}
            />

            <Breadcrumbs
                items={[
                    { name: 'Home', path: '/' },
                    { name: `Rugby in ${c.name}`, path: `/rugby-in/${city}` },
                ]}
            />

            <div className="text-center mb-10">
                <p className="text-xs uppercase tracking-widest text-[#fd80b5] font-semibold mb-2">
                    Central Florida Claymores RFC
                </p>
                <h1 className="text-4xl md:text-5xl font-claymore text-[#111111] mb-3">
                    Play Rugby Near {c.name}, Florida
                </h1>
                <div className="w-12 h-px bg-[#fd80b5] mx-auto mb-4" />
                <p className="text-lg text-[#555555] max-w-2xl mx-auto">{c.intro}</p>
            </div>

            <section className="prose prose-lg max-w-none text-[#333333] mb-10">
                <h2 className="font-claymore text-3xl text-[#111111] mt-10 mb-4">
                    Practice with the Claymores
                </h2>
                <p>
                    Based in Orlando, the Central Florida Claymores RFC compete in Division 3 of the Florida Rugby Union.
                    Players from {c.name} and across Central Florida are welcome at training, whatever their experience level.
                </p>
                <p>
                    <strong>{schedule.seasonLabel}:</strong> practice runs every {schedule.weekday}, {schedule.time}, at {schedule.venueName} in {schedule.venueCity}.
                </p>
                <p className="text-sm italic">
                    <Link href="/fixtures" className="text-[#77c3ef] hover:underline">{schedule.seasonalNote}</Link>
                </p>

                <h2 className="font-claymore text-3xl text-[#111111] mt-10 mb-4">
                    Why {c.name} players join the Claymores
                </h2>
                <ul>
                    <li>
                        <strong>Real competitive rugby.</strong> The Claymores compete in USA Rugby D3 through the Florida
                        Rugby Union, with state-final experience as recently as 2023.
                    </li>
                    <li>
                        <strong>No experience required.</strong> Our coaches develop players from absolute beginners into
                        contributors. If you&apos;ve never touched a rugby ball — that&apos;s fine.
                    </li>
                    <li>
                        <strong>Player-built culture.</strong> The club was founded and is run by players. Everyone earns
                        their spot, and the community extends far beyond {schedule.weekday} nights.
                    </li>
                    <li>
                        <strong>Year-round play.</strong> Central Florida&apos;s climate means we train all year and play
                        through fall, winter, and spring.
                    </li>
                </ul>

                <h2 className="font-claymore text-3xl text-[#111111] mt-10 mb-4">
                    Getting to practice from {c.name}
                </h2>
                <p>
                    {schedule.venueName} is at <strong>{schedule.venueAddress}</strong>.{' '}
                    <a href={directions.href} className="underline underline-offset-4">
                        Open driving directions from {c.name}
                    </a>
                    . You can change the starting point to your own address in Google Maps.
                </p>
                <p>
                    Show up to a {schedule.weekday} practice in athletic clothes and cleats if you have them. We&apos;ll handle the
                    rest. Or reach out beforehand and we&apos;ll meet you in the parking lot.
                </p>
            </section>

            <div className="mt-12 text-center bg-[#F9F9F9] rounded-xl p-8">
                <h2 className="text-2xl font-claymore text-[#111111] mb-3">Join the Claymores</h2>
                <p className="text-[#555555] mb-6 max-w-xl mx-auto">
                    If you&apos;re coming from {c.name}, check the practice details and let us know you&apos;re coming.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Link
                        href="/contact"
                        className="inline-block bg-[#77c3ef] text-white font-claymore text-lg px-8 py-3 rounded-md hover:bg-[#a0d5f5] transition-colors"
                    >
                        Join the Claymores
                    </Link>
                    <Link
                        href="/location"
                        className="inline-block border border-[#77c3ef] text-[#77c3ef] px-8 py-3 rounded-md font-semibold hover:bg-[#77c3ef]/10 transition-colors"
                    >
                        Practice Info
                    </Link>
                </div>
            </div>

            {/* Cross-link to other city pages */}
            <div className="mt-10 text-center text-sm text-[#555555]">
                <p className="mb-3 uppercase tracking-widest text-xs text-[#fd80b5] font-semibold">
                    Rugby across Central Florida
                </p>
                <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2">
                    {CITIES.filter((other) => other.slug !== c.slug).map((other) => (
                        <li key={other.slug}>
                            <Link
                                href={`/rugby-in/${other.slug}`}
                                className="text-[#77c3ef] hover:underline"
                            >
                                Rugby in {other.name}
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    )
}

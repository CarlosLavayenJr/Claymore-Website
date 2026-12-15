import { socialMetadata } from '@/lib/og'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Globe2 } from 'lucide-react'
import TeamPhotoGrid from '@/components/team-photo-grid'
import { Button } from '@/components/ui/button'
import { countries, internationalAlternates, internationalClubPhoto } from '@/lib/countries'
import { CountryFlag } from './country-flag'

export const metadata: Metadata = {
    title: 'International Rugby Community in Orlando',
    description: 'Meet the Central Florida Claymores, an Orlando rugby club with players from around the world.',
    alternates: { canonical: '/claymores', languages: internationalAlternates() },
    ...socialMetadata({
        title: 'International Rugby Community in Orlando',
        description: 'Meet the Central Florida Claymores, an Orlando rugby club with players from around the world.',
        url: '/claymores',
        imagePath: '/share/claymores',
    }),
}

export default function InternationalClubPage() {
    return (
        <div className="bg-white text-[#111111]">
            <div className="mx-auto grid max-w-7xl items-start gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-8">
                <section aria-labelledby="international-heading">
                    <p className="text-sm font-semibold text-[#a92763]">Central Florida Claymores RFC</p>
                    <h1 id="international-heading" className="mt-3 font-claymore text-4xl leading-tight sm:text-5xl">
                        Find your rugby family in Orlando
                    </h1>
                    <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#555555]">
                        Our players come from around the world. Whatever language you speak, there’s a place for you
                        at training, on match day, and at the social afterward.
                    </p>
                    <Button asChild variant="claymore" size="lg" className="mt-6">
                        <Link href="/join">Come to training</Link>
                    </Button>

                    <nav aria-labelledby="country-directory" className="mt-8">
                        <h2 id="country-directory" className="mb-3 font-claymore text-2xl">Explore by country or region</h2>
                        <ul className="divide-y divide-[#EAEAEA] rounded-lg border border-[#EAEAEA]">
                            {countries.map(country => (
                                <li key={country.slug}>
                                    <Link href={`/claymores/${country.slug}`} lang={country.language}
                                        className="group flex min-h-16 items-center gap-3 rounded-md px-4 py-2 transition-colors hover:bg-[#77c3ef]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0773a8]">
                                        {country.slug === 'latam'
                                            ? <Globe2 aria-hidden="true" className="mx-2 h-6 w-6 shrink-0 text-[#555555]" />
                                            : <CountryFlag flag={country.flags[0]} />}
                                        <span className="font-semibold group-hover:underline">{country.country}</span>
                                        <span className="ml-auto text-sm text-[#555555]">{country.languageName}</span>
                                        <ArrowRight aria-hidden="true" size={18} className="shrink-0 text-[#555555]" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </section>

                <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[#111111]">
                    <TeamPhotoGrid photos={[internationalClubPhoto]} count={1} shuffle={false} featured />
                </div>
            </div>
        </div>
    )
}

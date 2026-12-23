import { socialMetadata } from '@/lib/og'
import { pageTitle } from '@/lib/seo'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import TeamPhotoGrid from '@/components/team-photo-grid'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { countries, countryPhotoLabels, internationalAlternates } from '@/lib/countries'
import { CountryFlag } from '../country-flag'

type Props = { params: Promise<{ country: string }> }

export function generateStaticParams() {
    return countries.map(({ slug }) => ({ country: slug }))
}

async function getCountry(params: Props['params']) {
    const { country } = await params
    const content = countries.find(({ slug }) => slug === country)
    if (!content) notFound()
    return content
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const country = await getCountry(params)
    const canonical = `/claymores/${country.slug}`
    return {
        title: pageTitle(`${country.title} | ${country.country}`),
        description: country.description,
        alternates: { canonical, languages: internationalAlternates() },
        ...socialMetadata({
            title: country.title,
            description: country.description,
            url: canonical,
            locale: 'ogLocale' in country ? country.ogLocale : null,
        }),
    }
}

export default async function CountryPage({ params }: Props) {
    const country = await getCountry(params)
    const photoLabels = countryPhotoLabels[country.language]

    return (
        <article lang={country.language} className="bg-white text-[#111111]">
            <section className="border-b border-[#EAEAEA]">
                <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-2 lg:gap-16 lg:px-8">
                    <div>
                        <Link href="/claymores" className="text-sm font-semibold text-[#a92763] hover:underline">
                            {country.hub}
                        </Link>
                        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold text-[#555555]">
                            <div className="flex flex-wrap items-center gap-2">
                                {country.flags.map(flag => (
                                    <CountryFlag key={flag.src} flag={flag} labelled={country.flags.length > 1} />
                                ))}
                            </div>
                            <span>{country.country}</span>
                        </div>
                        <h1 className="mt-4 font-claymore text-4xl leading-tight sm:text-5xl">{country.title}</h1>
                        <p className="mt-4 max-w-lg text-lg leading-relaxed text-[#555555]">{country.intro}</p>
                        <Button asChild variant="claymore" size="lg" className="mt-6">
                            <Link href="/join">{country.join}</Link>
                        </Button>
                    </div>
                    <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
                        <TeamPhotoGrid photos={[country.hero]} count={1} shuffle={false} featured
                            openPhotoLabel={country.openPhoto} lightboxLabels={photoLabels} />
                    </div>
                </div>
            </section>

            <section className="container mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-[3fr_2fr] md:gap-12 md:py-16">
                <div>
                    <h2 className="mb-4 font-claymore text-3xl">{country.storyTitle}</h2>
                    <div className="space-y-4 text-base leading-relaxed text-muted-foreground">
                        {country.story.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
                        {country.slug === 'uk' && (
                            <Link href="/about" className="font-semibold text-[#a92763] underline">
                                Read more about the club’s founding
                            </Link>
                        )}
                    </div>
                </div>
                <Card className="self-start">
                    <CardHeader>
                        <h2 className="font-claymore text-2xl">{country.visitTitle}</h2>
                    </CardHeader>
                    <CardContent>
                        <p className="leading-relaxed text-muted-foreground">{country.visit}</p>
                        <Button asChild variant="link" className="mt-3 h-auto whitespace-normal px-0 text-left underline">
                            <Link href="/fixtures">{country.fixtures}</Link>
                        </Button>
                    </CardContent>
                </Card>
            </section>

            <section aria-labelledby="club-gallery" className="mx-auto max-w-6xl px-4 pb-12 md:pb-16">
                <h2 id="club-gallery" className="mb-6 font-claymore text-3xl">{country.gallery}</h2>
                <div className="overflow-hidden rounded-lg">
                    <TeamPhotoGrid photos={country.photos} count={country.photos.length} shuffle={false}
                        openPhotoLabel={country.openPhoto} lightboxLabels={photoLabels} />
                </div>
            </section>
        </article>
    )
}

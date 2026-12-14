import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { countries } from '@/lib/countries'

export const metadata: Metadata = {
    title: 'International Rugby Community in Orlando',
    description: 'Meet the Central Florida Claymores, an Orlando rugby club with players from around the world.',
    alternates: { canonical: '/claymores' },
}

export default function InternationalClubPage() {
    return (
        <div>
            <section className="bg-black px-4 py-16 text-center text-white sm:py-20">
                <h1 className="font-claymore text-4xl md:text-5xl">Find your rugby family in Orlando</h1>
                <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-gray-300">
                    The Central Florida Claymores bring together players from around the world.
                    Whatever language you speak, you’re welcome at our club.
                </p>
            </section>

            <div className="container mx-auto grid max-w-5xl gap-6 px-4 py-12 sm:grid-cols-2 sm:py-16">
                {countries.map(country => (
                    <Link key={country.slug} href={`/claymores/${country.slug}`} lang={country.language}
                        className="group rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#77c3ef]">
                        <Card className="h-full overflow-hidden">
                            <div className="relative aspect-video">
                                <Image src={country.hero.url} alt="" fill sizes="(max-width: 639px) 100vw, 50vw"
                                    className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-105" />
                            </div>
                            <CardContent className="p-6">
                                <h2 className="font-claymore text-3xl decoration-[#fd80b5] decoration-2 underline-offset-4 group-hover:underline">
                                    {country.country}
                                </h2>
                                <p className="mt-2 text-muted-foreground">{country.title}</p>
                            </CardContent>
                        </Card>
                    </Link>
                ))}
            </div>
        </div>
    )
}

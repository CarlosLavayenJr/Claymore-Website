import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { countries } from '@/lib/countries'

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
        title: country.title,
        description: country.description,
        alternates: { canonical },
        openGraph: {
            title: country.title,
            description: country.description,
            url: canonical,
            locale: country.language === 'pt-BR' ? 'pt_BR' : 'en_GB',
            images: ['/homepage/claymoresrfc.webp'],
        },
    }
}

export default async function CountryPage({ params }: Props) {
    const country = await getCountry(params)
    return (
        <article lang={country.language} className="mx-auto max-w-5xl px-6 py-12 sm:py-16">
            <Link href="/claymores" className="underline">{country.countries}</Link>
            <h1 className="mt-4 text-4xl font-bold sm:text-5xl">{country.title}</h1>
            <div className="relative mt-8 aspect-[2/1] overflow-hidden rounded-xl">
                <Image src="/homepage/claymoresrfc.webp" alt="Central Florida Claymores RFC"
                    fill sizes="(max-width: 1024px) 100vw, 976px" className="object-cover" />
            </div>
            <div className="mt-8 max-w-2xl space-y-4 text-lg">
                {country.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            </div>
            <div className="mt-8 flex flex-wrap gap-6 font-semibold underline">
                <Link href="/join">{country.join}</Link>
                <Link href="/fixtures">{country.fixtures}</Link>
            </div>
        </article>
    )
}

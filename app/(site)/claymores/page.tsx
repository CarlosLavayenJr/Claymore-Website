import type { Metadata } from 'next'
import Link from 'next/link'
import { countries } from '@/lib/countries'

export const metadata: Metadata = {
    title: 'International Rugby Community in Orlando',
    description: 'Meet the Central Florida Claymores, an Orlando rugby club with players from around the world.',
    alternates: { canonical: '/claymores' },
}

export default function InternationalClubPage() {
    return (
        <section className="mx-auto max-w-4xl px-6 py-16">
            <h1 className="text-4xl font-bold">Find your rugby family in Orlando</h1>
            <p className="mt-4 max-w-2xl text-lg">
                The Central Florida Claymores bring together players from around the world.
                Whatever language you speak, you’re welcome at our club.
            </p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
                {countries.map(country => (
                    <li key={country.slug}>
                        <Link className="block rounded-lg border border-current p-5 font-semibold hover:underline"
                            href={`/claymores/${country.slug}`} lang={country.language}>
                            {country.label}
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    )
}

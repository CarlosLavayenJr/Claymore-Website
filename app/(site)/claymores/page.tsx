import type { Metadata } from 'next'
import Link from 'next/link'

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
            <Link href="/join" className="mt-8 inline-block font-semibold underline">
                Come to training
            </Link>
        </section>
    )
}

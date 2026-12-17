import { pageTitle } from '@/lib/seo'
import { socialMetadata } from '@/lib/og'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import TeamPhotoGrid from '@/components/team-photo-grid'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { client } from '@/sanity/lib/client'
import { playerPhotosQuery, type SanityTeamPhoto } from '@/sanity/lib/queries'
import styles from './donate.module.css'

const photos = [
    {
        _id: 'image-2fcee478919f86c83c7f86d817bd52ca2d0023fd-1024x768-jpg',
        url: 'https://cdn.sanity.io/images/bw1seoll/production/2fcee478919f86c83c7f86d817bd52ca2d0023fd-1024x768.jpg',
        aspectRatio: 4 / 3,
        alt: 'Central Florida Claymores players posing together on the rugby pitch',
    },
    {
        _id: 'image-879bdbe27b4ffee9c27cb05ab27022a0c46696df-2048x1365-jpg',
        url: 'https://cdn.sanity.io/images/bw1seoll/production/879bdbe27b4ffee9c27cb05ab27022a0c46696df-2048x1365.jpg',
        aspectRatio: 2048 / 1365,
        alt: 'Claymores players walking with the referee on match day',
    },
    {
        _id: 'image-69827d630bb075ae244265f6548b39eb4285683f-1551x1034-jpg',
        url: 'https://cdn.sanity.io/images/bw1seoll/production/69827d630bb075ae244265f6548b39eb4285683f-1551x1034.jpg',
        aspectRatio: 1551 / 1034,
        alt: 'A Claymores player reaching for the rugby ball',
    },
]

export const revalidate = 3600

export const metadata: Metadata = {
    title: pageTitle('Donate to the Central Florida Claymores'),
    description: 'Support the Central Florida Claymores Rugby Football Club in Orlando with a donation via Zelle.',
    alternates: { canonical: '/donate' },
    ...socialMetadata({
        title: 'Donate to the Central Florida Claymores',
        description: 'Support the Central Florida Claymores Rugby Football Club in Orlando with a donation via Zelle.',
        url: '/donate',
        imagePath: '/share/donate',
    }),
}

export default async function DonatePage() {
    const socialPhotos = await client.fetch<SanityTeamPhoto[]>(playerPhotosQuery, { tag: 'night-outs' } as Record<string, string>)
        .catch(() => [])

    return (
        <div className={styles.page}>
            <section className="bg-black px-4 py-16 text-center text-white sm:py-20" aria-labelledby="donate-heading">
                <div className="mx-auto max-w-3xl">
                    <h1 id="donate-heading" className="mb-6 font-claymore text-4xl md:text-5xl">
                        Support the Claymores
                    </h1>
                    <p className="mb-8 text-xl text-gray-300">
                        Help keep club rugby going in Central Florida, on the pitch and in our community.
                    </p>
                    <Button asChild variant="claymore" size="lg">
                        <a href="#donate-zelle">Donate with Zelle</a>
                    </Button>
                </div>
            </section>

            <section aria-label="Claymores club photos">
                <TeamPhotoGrid photos={photos} count={photos.length} shuffle={false} />
            </section>

            <section className="container mx-auto max-w-4xl px-4 py-12 sm:py-16" aria-labelledby="donate-zelle">
                <Card className="grid items-center sm:grid-cols-[1fr_256px] sm:gap-6 sm:p-4">
                    <div>
                        <CardHeader>
                            <h2 id="donate-zelle" tabIndex={-1} className="scroll-mt-24 font-claymore text-3xl">
                                Donate with Zelle
                            </h2>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p className="leading-relaxed text-muted-foreground">
                                Any donation helps. Your contribution helps cover field rentals, referee fees, post-match
                                socials, and the everyday costs of running the club. It keeps the Claymores playing and
                                gives players, supporters, and visiting teams a place to get together after the final whistle.
                            </p>
                            <p className="leading-relaxed text-muted-foreground">
                                Scan the QR code with Zelle in your banking app. Confirm the recipient is
                                <strong className="font-semibold text-foreground"> Central Florida Claymores Rugby</strong> before sending.
                            </p>
                            <Button asChild variant="link" className="h-auto whitespace-normal px-0 text-left underline">
                                <Link href="/contact">Questions about donating?</Link>
                            </Button>
                        </CardContent>
                    </div>
                    <Image src="/assets/claymores-zelle-qr.png" alt="Zelle QR code for Central Florida Claymores Rugby"
                        width={288} height={288} unoptimized
                        className="mx-auto mb-5 h-auto w-full max-w-64 sm:mb-0" />
                </Card>
            </section>

            {socialPhotos.length > 0 && (
                <section aria-labelledby="club-socials">
                    <h2 id="club-socials" className="mb-6 px-4 text-center font-claymore text-3xl">
                        Club socials
                    </h2>
                    <TeamPhotoGrid
                        photos={socialPhotos.map(photo => ({ ...photo, alt: 'Central Florida Claymores club social' }))}
                        count={socialPhotos.length}
                        shuffle={false}
                    />
                </section>
            )}
        </div>
    )
}

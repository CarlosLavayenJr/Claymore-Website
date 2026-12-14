import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

const teamPhoto = 'https://cdn.sanity.io/images/bw1seoll/production/2fcee478919f86c83c7f86d817bd52ca2d0023fd-1024x768.jpg'
const matchPhoto = 'https://cdn.sanity.io/images/bw1seoll/production/69827d630bb075ae244265f6548b39eb4285683f-1551x1034.jpg'

export const metadata: Metadata = {
    title: 'Donate to the Central Florida Claymores',
    description: 'Support the Central Florida Claymores Rugby Football Club in Orlando with a donation via Zelle.',
    alternates: { canonical: '/donate' },
    openGraph: { url: '/donate', images: [{ url: teamPhoto, alt: 'Central Florida Claymores team on the pitch' }] },
}

export default function DonatePage() {
    return (
        <div className="bg-white text-[#111111]">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
                <section className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12" aria-labelledby="donate-heading">
                    <div>
                        <div className="mb-5 h-1 w-14 rounded-full bg-[#fd80b5]" aria-hidden="true" />
                        <h1 id="donate-heading" className="max-w-xl font-claymore text-5xl leading-none sm:text-6xl lg:text-7xl">
                            Support the Claymores
                        </h1>
                        <p className="mt-5 max-w-md text-lg leading-relaxed text-[#555555]">
                            Help keep club rugby going in Central Florida, on the pitch and in our community.
                        </p>
                        <a href="#donate-zelle"
                            className="mt-7 inline-block rounded-md bg-[#77c3ef] px-5 py-3 font-semibold text-[#111111] hover:bg-[#a0d5f5]">
                            Donate with Zelle
                        </a>
                    </div>
                    <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-[#EAEAEA]">
                        <Image src={teamPhoto} alt="Central Florida Claymores players posing together on the rugby pitch"
                            fill preload sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
                    </div>
                </section>

                <section id="donate-zelle" className="mt-10 grid scroll-mt-24 gap-5 border-t border-[#EAEAEA] pt-10 lg:mt-16 lg:grid-cols-2 lg:pt-14"
                    aria-labelledby="zelle-heading">
                    <div className="order-2 relative min-h-60 overflow-hidden rounded-lg border border-[#EAEAEA] lg:order-1">
                        <Image src={matchPhoto} alt="A Claymores player reaching for the ball on the pitch"
                            fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
                    </div>
                    <div className="order-1 rounded-lg border border-[#EAEAEA] p-5 sm:p-8 lg:order-2">
                        <div className="grid items-center gap-5 sm:grid-cols-[1fr_192px]">
                            <div>
                                <h2 id="zelle-heading" className="font-claymore text-3xl sm:text-4xl">
                                    Donate with Zelle
                                </h2>
                                <p className="mt-3 leading-relaxed text-[#555555]">
                                    Scan the QR code with Zelle in your banking app. Confirm the recipient is
                                    <strong className="font-semibold text-[#111111]"> Central Florida Claymores Rugby</strong> before sending.
                                </p>
                            </div>
                            <Image src="/assets/claymores-zelle-qr.png" alt="Zelle QR code for Central Florida Claymores Rugby"
                                width={288} height={288} unoptimized
                                className="mx-auto h-auto w-full max-w-[288px] sm:max-w-[192px]" />
                        </div>
                        <Link href="/contact"
                            className="mt-4 inline-block text-sm font-semibold decoration-[#fd80b5] decoration-2 underline underline-offset-4">
                            Questions about donating?
                        </Link>
                    </div>
                </section>
            </div>
        </div>
    )
}

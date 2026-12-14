import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

export const metadata: Metadata = {
    title: 'Donate to the Central Florida Claymores',
    description: 'Support the Central Florida Claymores Rugby Football Club in Orlando with a donation via Zelle.',
    alternates: { canonical: '/donate' },
}

export default function DonatePage() {
    return (
        <div>
            <section className="bg-black px-5 py-16 text-center text-white sm:py-20">
                <h1 className="font-claymore text-4xl sm:text-6xl">Support the Claymores</h1>
                <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-gray-300">
                    Help keep club rugby going in Central Florida. Every contribution supports the
                    Central Florida Claymores and the community we build on and off the pitch.
                </p>
            </section>

            <section className="mx-auto grid max-w-4xl items-center gap-8 px-5 py-12 sm:grid-cols-[1fr_288px] sm:gap-12 sm:py-16"
                aria-labelledby="zelle-heading">
                <div>
                    <h2 id="zelle-heading" className="font-claymore text-3xl">Donate with Zelle</h2>
                    <p className="mt-3 leading-relaxed">
                        Open Zelle in your banking app and scan the QR code. If you’re viewing this
                        page on your phone, enter the recipient email in your banking app.
                    </p>
                    <dl className="mt-5 space-y-3 rounded-lg border border-border p-4">
                        <div>
                            <dt className="text-sm text-muted-foreground">Recipient</dt>
                            <dd className="font-semibold">Central Florida Claymores Rugby</dd>
                        </div>
                        <div>
                            <dt className="text-sm text-muted-foreground">Zelle email</dt>
                            <dd className="break-all font-semibold">jmoncur80@gmail.com</dd>
                        </div>
                    </dl>
                    <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                        Confirm the recipient name in your banking app before sending.
                    </p>
                    <Link href="/contact" className="mt-5 inline-block text-sm font-semibold underline underline-offset-4">
                        Contact the club about donations
                    </Link>
                </div>
                <Image
                    src="/assets/claymores-zelle-qr.png"
                    alt="Zelle QR code for Central Florida Claymores Rugby"
                    width={288}
                    height={288}
                    unoptimized
                    className="mx-auto h-auto w-full max-w-[288px] rounded-lg border border-border"
                />
            </section>
        </div>
    )
}

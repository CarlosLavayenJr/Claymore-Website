import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, CalendarDays, MapPin, ShieldCheck } from 'lucide-react'
import AppStoreBadge from '@/components/app-store-badge'
import { appPageDescription, appPageTitle } from '@/lib/app-listing'
import { ogImage } from '@/lib/og'
import AppPreview from './app-preview'

const images = ogImage('/app')

export const metadata: Metadata = {
    title: appPageTitle,
    description: appPageDescription,
    alternates: { canonical: '/app' },
    openGraph: {
        type: 'website',
        siteName: 'Central Florida Claymores RFC',
        title: appPageTitle,
        description: appPageDescription,
        url: '/app',
        images,
    },
    twitter: { card: 'summary_large_image', title: appPageTitle, description: appPageDescription, images },
}

const features = [
    {
        icon: CalendarDays,
        title: 'Fixtures and results',
        description: 'Check kickoff times, club events, final scores and the Florida Rugby Union standings.',
    },
    {
        icon: MapPin,
        title: 'Practice and directions',
        description: 'Check training details and open directions to the pitch from the app.',
    },
    {
        icon: ShieldCheck,
        title: 'For club members',
        description: 'Sign in to tell coaches if you can play and view or pay your club dues.',
    },
]

export default function AppPage() {
    return (
        <div className="bg-white text-[#111111]">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <section aria-labelledby="app-heading" className="grid items-center gap-9 py-10 sm:gap-12 sm:py-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16 lg:py-16">
                    <div>
                        <div className="mb-5 flex items-center gap-3">
                            <Image src="/assets/app-preview/icon.png" width={52} height={52} alt="" className="rounded-xl border border-[#eaeaea]" />
                            <div>
                                <p className="font-semibold">Claymores RFC</p>
                                <p className="text-sm text-[#555555]">Free for iPhone</p>
                            </div>
                        </div>
                        <h1 id="app-heading" className="text-balance font-claymore text-[clamp(2.25rem,5.5vw,3.25rem)] leading-[1.08]">
                            Orlando rugby, in your pocket.
                        </h1>
                        <div aria-hidden="true" className="mt-5 h-0.5 w-12 bg-[#fd80b5]" />
                        <p className="mt-5 max-w-lg text-lg leading-relaxed text-[#555555]">
                            Follow the Central Florida Claymores from the first kickoff to the final score. Check
                            the calendar, find the pitch and see where we stand.
                        </p>
                        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                            <AppStoreBadge />
                            <a href="#app-preview" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#a92763] underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#12668e]">
                                Preview the app <ArrowDown aria-hidden="true" size={16} />
                            </a>
                        </div>
                    </div>
                    <AppPreview />
                </section>

                <section aria-label="App features" className="grid border-t border-[#eaeaea] py-8 sm:grid-cols-3 sm:gap-6 sm:py-11 lg:gap-10">
                    {features.map(({ icon: Icon, title, description }) => (
                        <div key={title} className="flex items-start gap-4 border-b border-[#eaeaea] py-5 last:border-0 sm:border-0 sm:py-0">
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#77c3ef]/20 text-[#154b6a]">
                                <Icon aria-hidden="true" size={21} strokeWidth={1.8} />
                            </span>
                            <div>
                                <h2 className="font-claymore text-xl leading-tight">{title}</h2>
                                <p className="mt-2 text-sm leading-relaxed text-[#555555]">{description}</p>
                            </div>
                        </div>
                    ))}
                </section>
                <p className="pb-10 text-sm text-[#555555]">
                    Need help with the app? <Link href="/contact" className="font-semibold text-[#a92763] underline underline-offset-4">Contact the club</Link>.
                </p>
            </div>
        </div>
    )
}

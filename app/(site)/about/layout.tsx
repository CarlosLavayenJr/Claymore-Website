import { pageTitle } from '@/lib/seo'
import type { Metadata } from 'next'
import { socialMetadata } from '@/lib/og'

export const metadata: Metadata = {
    title: pageTitle('About the Central Florida Claymores RFC | Orlando Rugby'),
    description:
        "The story of the Central Florida Claymores — Orlando's USA Rugby D3 club. Coaches, history, and how rugby grew in Central Florida since 2018.",
    keywords: [
        'Orlando rugby club history',
        'Central Florida rugby',
        'Claymores RFC about',
        'Orlando rugby coaches',
        'USA Rugby D3 Orlando',
    ],
    alternates: { canonical: '/about' },
    ...socialMetadata({
        title: 'About the Central Florida Claymores RFC | Orlando Rugby',
        description: "The story of the Central Florida Claymores — Orlando's USA Rugby D3 club since 2018.",
        url: '/about',
        type: 'website',
        imagePath: '/share/about',
    }),
}

export default function AboutLayout({ children }: { children: React.ReactNode }) {
    return children
}

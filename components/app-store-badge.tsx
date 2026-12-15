'use client'

import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { appStoreUrl } from '@/lib/app-listing'

export default function AppStoreBadge({ inFooter = false }: { inFooter?: boolean }) {
    const path = usePathname()
    if (inFooter && path === '/app') return null

    return (
        <a href={appStoreUrl} className="inline-flex self-start rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#77c3ef]">
            <Image
                src="/assets/app-store-badge.svg"
                alt="Download Claymores RFC on the App Store"
                width={120}
                height={40}
                className={inFooter ? 'h-10 w-auto' : 'h-12 w-auto'}
                unoptimized
            />
        </a>
    )
}

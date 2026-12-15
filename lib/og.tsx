import { ImageResponse } from 'next/og'
import type { Metadata } from 'next'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { CSSProperties, ReactNode } from 'react'

// Shared OG image template for the entire site.
//
// Every share card includes the vertical club logo and Claymore display type.

export const OG_SIZE = { width: 1200, height: 630 } as const
export const OG_CONTENT_TYPE = 'image/png' as const

const PINK = '#fd80b5'
const BLUE = '#77c3ef'
const BLUE_SOFT = '#a8c4d6'

let _claymoreFont: Buffer | null = null
let _bodyFont: Buffer | null = null
function loadClaymoreFont(): Buffer {
    if (!_claymoreFont) {
        _claymoreFont = readFileSync(join(process.cwd(), 'public/fonts/VIKING-N.woff'))
    }
    return _claymoreFont
}

function loadBodyFont(): Buffer {
    // Next ships this with ImageResponse. Custom font lists replace its defaults.
    return _bodyFont ??= readFileSync(join(process.cwd(), 'node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf'))
}

let _verticalLogo: string | null = null
function loadVerticalLogoDataUri(): string {
    if (!_verticalLogo) {
        const buf = readFileSync(join(process.cwd(), 'public/assets/Claymoresvertical.png'))
        _verticalLogo = `data:image/png;base64,${buf.toString('base64')}`
    }
    return _verticalLogo
}

export type BrandedOGProps = {
    /** Small uppercase label shown above the title (defaults to club name). */
    eyebrow?: string
    /** Large headline (rendered in Claymore display font). */
    title: string
    /** Optional supporting line under the title. */
    subtitle?: string
    /** Left-side line in the footer (defaults to claymoresrfc.com). */
    footerLeft?: string
    /** Right-side line in the footer (defaults to "Orlando · Florida Rugby Union"). */
    footerRight?: string
    /** Optional pill in the top-right corner (e.g. "WIN", "HOME"). */
    badge?: string
    /** Override the accent color used for eyebrow and badge. */
    accent?: string
    /** Optional extra block rendered between subtitle and footer (e.g. score). */
    extra?: ReactNode
    photo?: string
}

const containerStyle: CSSProperties = {
    height: '100%',
    width: '100%',
    display: 'flex',
    background: 'radial-gradient(ellipse 80% 60% at 50% 0%, #1a3a4a 0%, #0f2535 30%, #111111 70%)',
    color: '#fff',
    padding: '60px 70px',
    fontFamily: 'Geist',
}

function pickTitleSize(title: string, hasPhoto: boolean): number {
    const len = title.length
    if (hasPhoto) {
        if (len > 45) return 48
        if (len > 24) return 56
        return 70
    }
    if (len > 56) return 58
    if (len > 40) return 70
    if (len > 26) return 82
    return 96
}

function shortenText(value: string | undefined, limit: number) {
    const text = value?.replace(/\s+/g, ' ').trim()
    if (!text || text.length <= limit) return text
    const wordBoundary = text.lastIndexOf(' ', limit)
    return text.slice(0, wordBoundary > 0 ? wordBoundary : limit) + '…'
}

function brandedJsx(props: BrandedOGProps) {
    const {
        eyebrow,
        title,
        subtitle,
        footerLeft = 'claymoresrfc.com',
        footerRight = 'Orlando · Florida Rugby Union',
        badge,
        accent = PINK,
        extra,
        photo,
    } = props
    const headline = shortenText(title, photo ? 66 : 80) || 'Claymores RFC'
    const titleSize = pickTitleSize(headline, !!photo)
    const subtitleText = shortenText(subtitle, photo ? 100 : 130)

    return (
        <div style={containerStyle}>
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        alignItems: 'center',
                        marginRight: photo ? 30 : 56,
                        flexShrink: 0,
                    }}
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={loadVerticalLogoDataUri()} width={photo ? 150 : 210} height={photo ? 207 : 290} alt="" />
                </div>

            <div
                style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    minWidth: 0,
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 24,
                    }}
                >
                    <div
                        style={{
                            display: 'flex',
                            fontSize: 18,
                            letterSpacing: photo ? 3 : 5,
                            textTransform: 'uppercase',
                            color: accent,
                            fontWeight: 700,
                        }}
                    >
                        {eyebrow ?? 'Central Florida Claymores RFC'}
                    </div>
                    {badge && (
                        <div
                            style={{
                                display: 'flex',
                                background: accent,
                                color: '#0b1c25',
                                padding: '8px 20px',
                                borderRadius: 999,
                                fontSize: 18,
                                fontWeight: 800,
                                letterSpacing: 2,
                            }}
                        >
                            {badge}
                        </div>
                    )}
                </div>

                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 18,
                        paddingTop: 20,
                    }}
                >
                    <div
                        style={{
                            display: 'flex',
                            fontSize: titleSize,
                            lineHeight: 0.95,
                            fontWeight: 400,
                            letterSpacing: 1,
                            fontFamily: 'Claymore, Geist',
                            color: '#fff',
                            textTransform: 'uppercase',
                        }}
                    >
                        {headline}
                    </div>
                    {subtitleText && (
                        <div
                            style={{
                                display: 'flex',
                                fontSize: 28,
                                color: BLUE_SOFT,
                                lineHeight: 1.2,
                                maxWidth: 820,
                            }}
                        >
                            {subtitleText}
                        </div>
                    )}
                    {extra && <div style={{ display: 'flex' }}>{extra}</div>}
                </div>

                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 20,
                        color: BLUE,
                    }}
                >
                    <span>{footerLeft}</span>
                    {!photo && <span>{footerRight}</span>}
                </div>
            </div>
            {photo && (
                <div style={{ display: 'flex', alignItems: 'center', marginLeft: 28, flexShrink: 0 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo} width={310} height={310} alt="" style={{ borderRadius: 18 }} />
                </div>
            )}
        </div>
    )
}

export async function brandedPhotoResponse(props: BrandedOGProps, photoUrl?: string | null) {
    if (photoUrl) {
        try {
            const url = new URL(photoUrl)
            if (url.origin === 'https://cdn.sanity.io' && url.pathname.startsWith('/images/')) {
                url.search = new URLSearchParams({ w: '620', h: '620', fit: 'crop', fm: 'jpg', q: '82' }).toString()
                const response = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(3500) })
                if (response.ok && response.headers.get('content-type')?.startsWith('image/jpeg')) {
                    const photo = Buffer.from(await response.arrayBuffer()).toString('base64')
                    return brandedImageResponse({ ...props, photo: `data:image/jpeg;base64,${photo}` })
                }
            }
        } catch {
            // Continue with the club logo and text if a cover image is unavailable.
        }
    }
    return brandedImageResponse(props)
}

export function brandedImageResponse(
    props: BrandedOGProps,
    opts?: { size?: { width: number; height: number } }
): ImageResponse {
    const size = opts?.size ?? OG_SIZE
    return new ImageResponse(brandedJsx(props), {
        ...size,
        headers: { 'Cache-Control': 'public, max-age=300' },
        fonts: [
            {
                name: 'Claymore',
                data: loadClaymoreFont(),
                weight: 400,
                style: 'normal',
            },
            { name: 'Geist', data: loadBodyFont(), weight: 400, style: 'normal' },
        ],
    })
}

// Explicit image routes give crawlers a stable URL even inside a route group.
export function socialMetadata({
    title,
    description,
    url,
    locale = 'en_US',
    type = 'website',
    imagePath,
}: {
    title: string
    description: string
    url: string
    locale?: string | null
    type?: 'website' | 'article'
    imagePath?: string
}): Pick<Metadata, 'openGraph' | 'twitter'> {
    const pagePath = url === '/' ? '' : url
    const images = [{
        url: imagePath ?? `${pagePath}/opengraph-image`,
        ...OG_SIZE,
        type: OG_CONTENT_TYPE,
        alt: `${title} · Claymores RFC crest`,
    }]
    return {
        openGraph: {
            title, description, url, images, type,
            locale: locale ?? undefined,
            siteName: 'Central Florida Claymores RFC',
        },
        twitter: { card: 'summary_large_image', title, description, images },
    }
}

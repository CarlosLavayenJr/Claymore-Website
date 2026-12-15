'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Maximize2 } from 'lucide-react'
import type { Labels } from 'yet-another-react-lightbox'
import Lightbox from '@/components/Lightbox'
import type { SanityTeamPhoto } from '@/sanity/lib/queries'

interface Props {
    photos: (SanityTeamPhoto & { alt?: string })[]
    count?: number
    shuffle?: boolean
    featured?: boolean
    openPhotoLabel?: string
    lightboxLabels?: Labels
}

export default function TeamPhotoGrid({
    photos, count = 4, shuffle = true, featured = false, openPhotoLabel = 'Open photo', lightboxLabels,
}: Props) {
    const [shuffled, setShuffled] = useState<Props['photos']>([])

    useEffect(() => {
        if (shuffle) setShuffled([...photos].sort(() => Math.random() - 0.5).slice(0, count))
    }, [photos, count, shuffle])

    const displayed = shuffle ? shuffled : photos.slice(0, count)

    const [activeIndex, setActiveIndex] = useState(-1)

    const urls = displayed.map(p => p.url)

    if (displayed.length === 0) return null

    const n = displayed.length
    const cols =
        n === 1 ? 'grid-cols-1' :
        n === 2 ? 'grid-cols-2' :
        n === 3 ? 'grid-cols-3' :
        n === 4 ? 'grid-cols-2 md:grid-cols-4' :
        n === 6 ? 'grid-cols-2 md:grid-cols-3' :
        n % 4 === 0 ? 'grid-cols-2 md:grid-cols-4' :
        n % 3 === 0 ? 'grid-cols-3' :
        'grid-cols-2 md:grid-cols-4'

    return (
        <>
            <div className={`grid ${cols} ${featured ? 'absolute inset-0' : ''}`}>
                {displayed.map((photo, i) => (
                    <button
                        key={photo._id}
                        type="button"
                        aria-label={`${openPhotoLabel} ${i + 1}: ${photo.alt ?? 'Central Florida Claymores RFC'}`}
                        aria-haspopup="dialog"
                        onClick={() => setActiveIndex(i)}
                        className={`relative cursor-zoom-in overflow-hidden group focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#77c3ef] ${featured ? '' : 'h-48 md:h-56'}`}
                    >
                        <Image
                            src={photo.url}
                            alt={photo.alt ?? 'Central Florida Claymores RFC'}
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                            preload={featured}
                            sizes={featured ? '(max-width: 767px) 100vw, (max-width: 1280px) 50vw, 640px'
                                : n === 3 ? '33vw' : '(max-width: 768px) 50vw, 25vw'}
                        />
                        <div aria-hidden="true" className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300" />
                        <span aria-hidden="true" className="absolute bottom-2 right-2 rounded-md bg-black/70 p-2 text-white sm:bottom-3 sm:right-3">
                            <Maximize2 size={16} />
                        </span>
                    </button>
                ))}
            </div>

            <Lightbox
                images={urls}
                altTexts={displayed.map(photo => photo.alt ?? 'Central Florida Claymores RFC')}
                labels={lightboxLabels}
                index={activeIndex}
                onClose={() => setActiveIndex(-1)}
            />
        </>
    )
}

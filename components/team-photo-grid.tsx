'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Maximize2 } from 'lucide-react'
import Lightbox from '@/components/Lightbox'
import type { SanityTeamPhoto } from '@/sanity/lib/queries'

interface Props {
    photos: (SanityTeamPhoto & { alt?: string })[]
    count?: number
    shuffle?: boolean
}

export default function TeamPhotoGrid({ photos, count = 4, shuffle = true }: Props) {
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
            <div className={`grid ${cols}`}>
                {displayed.map((photo, i) => (
                    <button
                        key={photo._id}
                        type="button"
                        aria-label={`Open photo ${i + 1}: ${photo.alt ?? 'Central Florida Claymores RFC'}`}
                        aria-haspopup="dialog"
                        onClick={() => setActiveIndex(i)}
                        className="relative h-48 cursor-zoom-in overflow-hidden group focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#77c3ef] md:h-56"
                    >
                        <Image
                            src={photo.url}
                            alt={photo.alt ?? 'Central Florida Claymores RFC'}
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                            sizes={n === 3 ? '33vw' : '(max-width: 768px) 50vw, 25vw'}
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
                index={activeIndex}
                onClose={() => setActiveIndex(-1)}
            />
        </>
    )
}

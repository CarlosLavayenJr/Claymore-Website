'use client'

import { useState } from 'react'
import Image from 'next/image'

const screens = [
    { name: 'Home', file: 'home', alt: 'App home with the Next Up card, standings preview and practice details' },
    { name: 'Calendar', file: 'calendar', alt: 'App calendar with upcoming games, club events and filters' },
    { name: 'Standings', file: 'standings', alt: 'App standings with a season selector and the Men’s Division 3 table' },
]

export default function AppPreview() {
    const [selected, setSelected] = useState(0)
    const screen = screens[selected]

    return (
        <figure id="app-preview" aria-label="Claymores RFC app preview" className="relative isolate flex min-w-0 scroll-mt-24 flex-col items-center overflow-hidden rounded-3xl border border-[#dceaf2] bg-[#f3faff] px-3 py-6 sm:px-8 sm:py-8">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_82%,#fde5f1_0%,transparent_52%),radial-gradient(ellipse_at_14%_12%,#cfeafb_0%,transparent_66%)]" />
            <div role="group" aria-label="Preview a screen" className="mb-5 inline-flex max-w-full flex-wrap justify-center gap-1 rounded-full border border-white bg-white/90 p-1 shadow-sm sm:mb-6">
                {screens.map(({ name, file }, index) => (
                    <button
                        key={file}
                        type="button"
                        aria-pressed={index === selected}
                        onClick={() => setSelected(index)}
                        className="min-h-10 rounded-full px-3 text-sm font-semibold text-[#384953] transition-colors hover:bg-[#e7f5fc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12668e] aria-pressed:bg-[#d7effb] aria-pressed:text-[#102f42] sm:px-4"
                    >
                        {name}
                    </button>
                ))}
            </div>
            <div className="w-full max-w-[16rem] rounded-[2rem] bg-[#182026] p-[6px] shadow-[0_24px_56px_-24px_rgba(19,53,74,0.55)] ring-1 ring-black/10 sm:max-w-[16.5rem]">
                <div className="overflow-hidden rounded-[1.65rem] bg-white">
                    <Image
                        src={`/assets/app-preview/${screen.file}.webp`}
                        alt={screen.alt}
                        width={780}
                        height={1688}
                        loading="eager"
                        className="block h-auto w-full"
                        unoptimized
                    />
                </div>
            </div>
        </figure>
    )
}

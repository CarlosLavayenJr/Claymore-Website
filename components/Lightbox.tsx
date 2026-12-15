'use client'

import YARLightbox, { type Labels } from 'yet-another-react-lightbox'
import 'yet-another-react-lightbox/styles.css'

interface LightboxProps {
    images: string[]
    altTexts?: string[]
    labels?: Labels
    index: number       // -1 = closed
    onClose: () => void
}

export default function Lightbox({ images, altTexts, labels, index, onClose }: LightboxProps) {
    return (
        <YARLightbox
            open={index >= 0}
            close={onClose}
            index={index}
            labels={labels}
            slides={images.map((src, i) => ({ src, alt: altTexts?.[i] }))}
        />
    )
}

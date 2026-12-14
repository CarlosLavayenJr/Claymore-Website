import Image from 'next/image'

export function CountryFlag({ flag }: { flag: { src: string; width: number; height: number } }) {
    return (
        <Image {...flag} alt="" unoptimized
            className="h-auto w-10 shrink-0 rounded-sm ring-1 ring-black/10" />
    )
}

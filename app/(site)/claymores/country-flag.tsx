import Image from 'next/image'

export function CountryFlag({ flag, labelled = false }: {
    flag: { src: string; width: number; height: number; name: string }
    labelled?: boolean
}) {
    return (
        <Image src={flag.src} width={flag.width} height={flag.height} alt={labelled ? flag.name : ''} unoptimized
            className="h-auto w-10 shrink-0 rounded-sm ring-1 ring-black/10" />
    )
}

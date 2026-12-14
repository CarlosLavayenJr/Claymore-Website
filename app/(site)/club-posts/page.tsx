import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { memberApi } from '@/lib/claymores/member'

export const metadata: Metadata = {
    title: 'Club posts',
    description: 'Game reminders and announcements from the Central Florida Claymores.',
    robots: { index: false, follow: false },
}

const publishedDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'America/New_York' })

export default async function ClubPostsPage() {
    const session = await memberApi()
    if (!session) redirect('/sign-in?callbackUrl=%2Fclub-posts')

    const result = await session.api.playerClubPosts()
    if (!result.ok && result.status === 401) redirect('/sign-in?error=expired&callbackUrl=%2Fclub-posts')
    if (!result.ok && result.status === 403) notFound()

    return (
        <div className="container mx-auto max-w-4xl px-4 py-12">
            <header className="mb-10 text-center">
                <Link href="/blog" className="text-sm font-semibold text-[#b02a64] hover:underline">Club news</Link>
                <h1 className="mb-3 mt-3 font-claymore text-5xl text-[#111111] md:text-6xl">Club posts</h1>
                <div className="mx-auto h-px w-12 bg-[#fd80b5]" aria-hidden="true" />
            </header>
            {!result.ok ? (
                <p className="text-center text-muted-foreground">Club posts are temporarily unavailable.</p>
            ) : result.data.length === 0 ? (
                <p className="text-center text-muted-foreground">No club posts yet.</p>
            ) : (
                <div className="space-y-6">
                    {result.data.map(post => (
                        <Card key={post.id} id={post.id} className="scroll-mt-24">
                            <CardHeader>
                                <h2 className="break-words font-claymore text-2xl">{post.title}</h2>
                                <time dateTime={post.publishedAt} className="text-sm text-muted-foreground">
                                    {publishedDate.format(new Date(post.publishedAt))}
                                </time>
                            </CardHeader>
                            <CardContent>
                                <p className="whitespace-pre-wrap break-words">{post.body}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}

import { randomUUID } from 'node:crypto'
import Link from 'next/link'
import { ClubPostForm } from './push-forms'
import { CardHeading, linkClass, MemberCard } from '@/components/members/member-ui'

export function ClubPostsSection() {
    return (
        <MemberCard className="max-w-2xl space-y-4">
            <CardHeading>New club post</CardHeading>
            <p className="text-sm text-[#555555]">
                Posts appear on the website and in the app. Choose an audience to send an app notification when you publish.
            </p>
            <ClubPostForm initialId={randomUUID()} />
            <Link href="/club-posts" className={linkClass}>View club posts</Link>
        </MemberCard>
    )
}

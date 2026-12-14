'use client'

import { useActionState } from 'react'
import { publishClubPost, remindOutstandingDues, type ClubPostFormState, type PushFormState } from './actions'
import { ConfirmSubmit } from '@/components/members/confirm-submit'
import { ctaClass, inputClass, labelClass, Notice, secondaryCtaClass } from '@/components/members/member-ui'

export function ClubPostForm({ initialId }: { initialId: string }) {
    const [state, action, pending] = useActionState<ClubPostFormState, FormData>(publishClubPost, { id: null, outcome: null })
    const locked = state.retrySame === true
    return (
        <form action={action} className="space-y-4">
            {state.outcome && <Notice tone={state.outcome.tone} title={state.outcome.message} />}
            <input type="hidden" name="id" value={state.id ?? initialId} />
            <div>
                <label htmlFor="club-post-title" className={labelClass}>Title</label>
                <input id="club-post-title" name="title" required maxLength={100} readOnly={locked}
                    defaultValue={state.draft?.title ?? ''} className={`${inputClass} mt-1`} />
            </div>
            <div>
                <label htmlFor="club-post-body" className={labelClass}>Message</label>
                <textarea id="club-post-body" name="body" required maxLength={500} rows={4} readOnly={locked}
                    defaultValue={state.draft?.body ?? ''} className={`${inputClass} mt-1`} />
            </div>
            <div>
                <label htmlFor="club-post-alert" className={labelClass}>Notification type</label>
                <select id="club-post-alert" name="alert" disabled={locked} defaultValue={state.draft?.alert ?? ''}
                    className={`${inputClass} mt-1`}>
                    <option value="">Post only</option>
                    <option value="matches">Match updates</option>
                    <option value="practice">Club events &amp; practice</option>
                </select>
                {locked && <input type="hidden" name="alert" value={state.draft?.alert ?? ''} />}
            </div>
            <div>
                <label htmlFor="club-post-audience" className={labelClass}>Send push to</label>
                <select id="club-post-audience" name="audience" disabled={locked} defaultValue={state.draft?.audience ?? 'players'}
                    aria-describedby="club-post-audience-help" className={`${inputClass} mt-1`}>
                    <option value="players">Players</option>
                    <option value="coaches">Coaches</option>
                    <option value="players_and_coaches">Players and coaches</option>
                    <option value="all">All subscribers</option>
                </select>
                <p className="mt-1 text-sm text-[#555555]" id="club-post-audience-help">
                    The audience applies to the push. Club posts require sign-in.
                </p>
                {locked && <input type="hidden" name="audience" value={state.draft?.audience ?? 'players'} />}
            </div>
            <button type="submit" className={ctaClass} disabled={pending}>
                {pending ? 'Publishing…' : locked ? 'Retry same post' : 'Publish club post'}
            </button>
        </form>
    )
}

export function DuesReminderForm() {
    const [outcome, action] = useActionState<PushFormState, FormData>(remindOutstandingDues, null)
    return (
        <form action={action} className="mb-4 space-y-3">
            {outcome && <Notice tone={outcome.tone} title={outcome.message} />}
            <ConfirmSubmit
                message="Send a private push to members with a remaining dues balance who turned on dues reminders?"
                className={secondaryCtaClass}
            >
                Remind unpaid members
            </ConfirmSubmit>
        </form>
    )
}

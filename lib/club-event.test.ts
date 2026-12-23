import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CLUB_NAME, MAX_PAGE_TITLE_LENGTH, clubEventName, fixturePageTitle, isClubEvent, legacyMatchSlug, matchLabel, matchSlug, orlandoDateTime, pageTitle } from './seo'

test('titles that already name the club skip the layout suffix', () => {
    assert.deepEqual(pageTitle('Rugby Near Kissimmee, FL | Central Florida Claymores RFC'), { absolute: 'Rugby Near Kissimmee, FL | Central Florida Claymores RFC' })
    assert.equal(pageTitle('Privacy Policy'), 'Privacy Policy')
})

test('long page titles fit the layout suffix and avoid repeating club branding', () => {
    const titles = [
        '2025 Florida Rugby Union Season Preview — Central Florida Claymores RFC',
        'From South Africa to rugby in Orlando | South Africa',
        'Join Orlando Rugby | No Experience Needed',
        'An unusually long headline about a rugby club and its community in Orlando and Central Florida',
    ]
    for (const title of titles) {
        const result = pageTitle(title)
        const resolved = typeof result === 'string' ? `${result} | ${CLUB_NAME}` : result.absolute
        assert.ok(resolved.length <= MAX_PAGE_TITLE_LENGTH, resolved)
        assert.ok((resolved.match(/Claymores/gi) ?? []).length <= 1, resolved)
    }
    assert.deepEqual(pageTitle(titles[0]), { absolute: '2025 Florida Rugby Union Season Preview — Claymores RFC' })
})

test('fixture search titles retain the opponent, score and date within the limit', () => {
    assert.deepEqual(fixturePageTitle('Claymores Fall to Gainesville Hogs 22–62', '2026-11-21'), {
        absolute: 'Claymores Fall to Gainesville Hogs 22–62 — Nov 21, 2026',
    })
    assert.deepEqual(fixturePageTitle('Claymores Defeat Sarasota 45–10', '2026-11-21'), {
        absolute: 'Claymores Defeat Sarasota 45–10 — Nov 21, 2026 | Orlando Rugby',
    })
    assert.equal(fixturePageTitle('Annual Highland Games', '2027-01-16'), 'Annual Highland Games — Jan 16, 2027')
})

test('Claymores vs Claymores is a club event; real games are not', () => {
    assert.equal(isClubEvent({ homeTeam: 'Claymores', awayTeam: 'Claymores' }), true)
    assert.equal(isClubEvent({ homeTeam: 'Claymores', awayTeam: 'Lakeland (D3)' }), false)
    assert.equal(isClubEvent({ homeTeam: 'Daytona (D3)', awayTeam: 'Claymores' }), false)
})

test('club event names come from the competition, in title case', () => {
    assert.equal(clubEventName({ competition: 'Annual Highland games' }), 'Annual Highland Games')
    assert.equal(clubEventName({ competition: '  ' }), 'Club event')
    assert.equal(clubEventName({}), 'Club event')
})

test('members see a club event by its name, a match by its opponent', () => {
    assert.equal(matchLabel({ homeTeam: 'Claymores', awayTeam: 'Claymores', competition: 'Annual Highland games' }), 'Annual Highland Games')
    assert.equal(matchLabel({ homeTeam: 'Claymores', awayTeam: 'Lakeland' }), 'vs Lakeland')
    assert.equal(matchLabel({ homeTeam: 'Daytona', awayTeam: 'Claymores' }), 'at Daytona')
})

test('match times carry Orlando\'s offset for that day', () => {
    assert.equal(orlandoDateTime('2027-01-16', '13:00:00'), '2027-01-16T13:00:00-05:00')
    assert.equal(orlandoDateTime('2026-10-03', '11:00:00'), '2026-10-03T11:00:00-04:00')
    assert.equal(orlandoDateTime('2027-03-14', '14:00:00'), '2027-03-14T14:00:00-04:00')
    assert.equal(orlandoDateTime('2026-11-01', '14:00:00'), '2026-11-01T14:00:00-05:00')
})

test('club events get a slug from their name, matches keep home-vs-away', () => {
    const festival = { date: '2026-12-12', homeTeam: 'Claymores', awayTeam: 'Claymores', competition: 'Tampa Rugby Festival' }
    assert.equal(matchSlug(festival), '2026-12-12-tampa-rugby-festival')
    assert.equal(legacyMatchSlug(festival), '2026-12-12-claymores-vs-claymores')
    assert.equal(matchSlug({ date: '2027-01-16', homeTeam: 'Claymores', awayTeam: 'Claymores' }), '2027-01-16-club-event')
    assert.equal(matchSlug({ date: '2027-01-23', homeTeam: 'Claymores', awayTeam: 'Lakeland' }), '2027-01-23-claymores-vs-lakeland')
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clubEventName, isClubEvent, legacyMatchSlug, matchLabel, matchSlug, orlandoDateTime } from './seo'

test('titles that already name the club skip the layout suffix', async () => {
    const { pageTitle } = await import('./seo')
    assert.deepEqual(pageTitle('Rugby Near Kissimmee, FL | Central Florida Claymores RFC'), { absolute: 'Rugby Near Kissimmee, FL | Central Florida Claymores RFC' })
    assert.equal(pageTitle('Privacy Policy'), 'Privacy Policy')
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

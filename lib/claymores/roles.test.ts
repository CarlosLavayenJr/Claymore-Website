import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canPickLineups, canRemoveMember, isClubAdmin, isInvitableRole, isStaffRole, isSuperAdmin, paysDues, plays, roleLabel } from './roles'

test('coaches and the super admin pick lineups; admins only see them', () => {
    assert.deepEqual(['superadmin', 'coach', 'admin', 'player'].map(canPickLineups), [true, true, false, false])
    assert.deepEqual(['superadmin', 'coach', 'admin', 'player', null].map(isClubAdmin), [true, true, true, false, false])
})

test('everyone plays except coaches', () => {
    assert.deepEqual(['superadmin', 'coach', 'admin', 'player', 'alumni'].map(plays), [true, false, true, true, true])
})

test('alumni are members who play but get no automatic dues', () => {
    assert.equal(isInvitableRole('alumni'), true)
    assert.equal(isClubAdmin('alumni'), false)
    assert.equal(isStaffRole('alumni'), false)
    assert.equal(roleLabel('alumni'), 'Alumni')
    assert.deepEqual(['player', 'alumni', 'coach', 'admin'].map(paysDues), [true, false, false, true])
})

test('admins remove players and alumni; only the super admin removes staff', () => {
    assert.equal(canRemoveMember('admin', 'player', false), true)
    assert.equal(canRemoveMember('coach', 'alumni', false), true)
    assert.equal(canRemoveMember('admin', 'coach', false), false)
    assert.equal(canRemoveMember('superadmin', 'admin', false), true)
    assert.equal(canRemoveMember('superadmin', 'superadmin', false), false)
    assert.equal(canRemoveMember('superadmin', 'player', true), false)
    assert.equal(canRemoveMember('player', 'player', false), false)
})

test('only the super admin hands out roles, and the super admin is never an invitation', () => {
    assert.equal(isSuperAdmin('superadmin'), true)
    assert.equal(isSuperAdmin('admin'), false)
    assert.equal(isInvitableRole('coach'), true)
    assert.equal(isInvitableRole('superadmin'), false)
    assert.deepEqual(['admin', 'coach', 'player'].map(isStaffRole), [true, true, false])
    assert.equal(roleLabel('superadmin'), 'Super admin')
})

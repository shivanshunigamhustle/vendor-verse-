import { test } from 'node:test'
import assert from 'node:assert/strict'
import { searchIndustries } from '../../packages/shared/taxonomy-search.js'

const industries = [
  { id: 'i_home', name: 'Home services', subs: ['Plumbing', 'Electrician'] },
  { id: 'i_constr', name: 'Construction', subs: ['Electrical projects'] },
  { id: 'other', name: 'Other', subs: [] },
]

test('empty search preserves industry order without claiming subcategory matches', () => {
  const results = searchIndustries(industries, '  ')
  assert.deepEqual(results.map(({ industry }) => industry.id), industries.map(({ id }) => id))
  assert.ok(results.every(({ matchedSubcategories }) => matchedSubcategories.length === 0))
})

test('aliases work across industries and rank the strongest match first', () => {
  const results = searchIndustries(industries, ' ELECTRICITY! ')
  assert.equal(results[0].industry.id, 'i_home')
  assert.ok(results[0].matchedSubcategories.includes('Electrician'))
  assert.ok(results.some(({ industry }) => industry.id === 'i_constr'))
})

test('search handles typos and returns only matching subcategories', () => {
  const results = searchIndustries(industries, 'plumbr')
  assert.equal(results[0].industry.id, 'i_home')
  assert.deepEqual(results[0].matchedSubcategories, ['Plumbing'])
})

test('unmatched queries return no results and inputs are not mutated', () => {
  const before = structuredClone(industries)
  assert.deepEqual(searchIndustries(industries, 'xyzzy'), [])
  assert.deepEqual(industries, before)
})

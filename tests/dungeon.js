// @ts-ignore
import test from 'ava'
import {createTestDungeon} from '../src/content/dungeons.js'
import actions from '../src/game/actions.js'
import Dungeon, {defaultOptions} from '../src/game/dungeon.js'
import {MonsterRoom} from '../src/game/rooms.js'
import {Monster} from '../src/game/monster.js'
import {getCurrRoom, isCurrRoomCompleted, isDungeonCompleted} from '../src/game/utils-state.js'

const a = actions

test('can create rooms with many monsters', (t) => {
	const room = MonsterRoom(Monster(), Monster())
	t.is(room.monsters.length, 2)
})

test('can create a dungeon', (t) => {
	const d = Dungeon({height: 5, width: 1})
	t.is(d.graph.length, 5 + 2) // +2 because start+end
})

test('can set a dungeon', (t) => {
	const dungeon = Dungeon()
	let state = a.createNewState()
	state = a.setDungeon(state, dungeon)
	t.deepEqual(state.dungeon.id, dungeon.id, 'setting dungeon works')
})

test('we know when a monster room is won', (t) => {
	let state = a.createNewState()
	state = a.setDungeon(state, createTestDungeon())
	state.dungeon.y = 1
	t.false(isCurrRoomCompleted(state))
	getCurrRoom(state).monsters[0].currentHealth = 0
	t.true(isCurrRoomCompleted(state))
})

test('we know when a monster room with many monsters is completed', (t) => {
	let state = a.createNewState()
	state = a.setDungeon(state, Dungeon({height: 1, width: 1}))
	state.dungeon.graph[1][0].room = MonsterRoom(Monster(), Monster())
	state.dungeon.y = 1
	t.false(isCurrRoomCompleted(state))
	t.false(isDungeonCompleted(state))
	getCurrRoom(state).monsters[0].currentHealth = 0
	t.false(isCurrRoomCompleted(state), 'one more to kill')
	getCurrRoom(state).monsters[1].currentHealth = 0
	t.true(isCurrRoomCompleted(state))
})

test.todo('we know when a campfire has been used')

test('we can navigate a dungeon', (t) => {
	let state = a.createNewState()
	state = a.setDungeon(state, Dungeon())
	t.is(state.dungeon.x, 0)
	t.is(state.dungeon.y, 0)
	// Go through the next room.
	const nextState = a.move(state, {move: {x: 0, y: 1}})
	t.is(nextState.dungeon.x, 0)
	t.is(nextState.dungeon.y, 1)
})

test('paths persist independently of graph mutations', (t) => {
	const dungeon = Dungeon({height: 3, width: 3})

	// Store original path data
	const originalPathCount = dungeon.paths.length
	const originalFirstPath = JSON.stringify(dungeon.paths[0])

	// Mutate navigation state
	dungeon.y = 2
	dungeon.graph[1][0].didVisit = true
	dungeon.graph[2][0].didVisit = true

	// Paths remain unchanged
	t.is(dungeon.paths.length, originalPathCount, 'path count unchanged')
	t.is(JSON.stringify(dungeon.paths[0]), originalFirstPath, 'path data unchanged')
})

test('dungeon options do not mutate the shared defaults', (t) => {
	const snapshot = {...defaultOptions}
	Dungeon({width: 3, height: 2, minRooms: 1, maxRooms: 2, roomTypes: 'mmmce'})
	t.deepEqual(defaultOptions, snapshot)
	const dungeon = Dungeon()
	t.is(dungeon.graph.length, snapshot.height + 2)
	t.is(dungeon.graph[1].length, snapshot.width)
})

test('room types accept lowercase letters and ignore stray characters', (t) => {
	for (const roomTypes of ['e', ' e! ']) {
		const dungeon = Dungeon({width: 1, height: 4, roomTypes})
		// The first three floors have fixed rules.
		t.is(dungeon.graph[4][0].type, 'E')
	}
})

test('clearing room types or entering no valid letters uses the default rooms', (t) => {
	for (const roomTypes of ['', 'xyz']) {
		const dungeon = Dungeon({width: 1, height: 4, roomTypes})
		t.true(defaultOptions.roomTypes.includes(dungeon.graph[4][0].type))
	}
})

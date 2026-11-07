import { test } from 'node:test'
import assert from 'node:assert/strict'
import { placeTutorial } from './tutorialPosition.js'

test('places tutorial beside the desktop navigation without covering it', () => {
    const p = placeTutorial({left:32,top:120,right:252,bottom:260},1280,800,320)
    assert.ok(p.x > p.hole.right)
    assert.ok(p.x+p.width <= 1280-16)
})
test('places tutorial to the left of the photograph near the right edge', () => {
    const p = placeTutorial({left:900,top:150,right:1240,bottom:600},1280,800,320)
    assert.ok(p.x+p.width < p.hole.x)
})
test('uses space below the mobile capture selector', () => {
    const p = placeTutorial({left:20,top:80,right:355,bottom:190},375,812,320)
    assert.ok(p.y > p.hole.bottom)
    assert.ok(p.x>=16 && p.x+p.width<=359)
})
test('keeps the card within short and narrow viewports', () => {
    for(const [w,h] of [[320,568],[568,320],[768,600]]){
        const p=placeTutorial({left:20,top:32,right:w-20,bottom:h-20},w,h,410)
        assert.ok(p.x>=16 && p.x+p.width<=w-16)
        assert.ok(p.y>=16 && p.y+Math.min(410,h-32)<=h-16)
    }
})
test('remains usable when the target is not mounted', () => {
    const p=placeTutorial(null,375,812,320)
    assert.equal(p.hole,null)
    assert.ok(p.x>=16 && p.y>=16)
})

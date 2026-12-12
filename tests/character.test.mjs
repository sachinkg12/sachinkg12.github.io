import test from 'node:test';
import assert from 'node:assert/strict';
import {clampCharacter,walkPosition} from '../site/assistant/character.mjs';

test('a dropped character remains reachable at every viewport edge, including after a smaller resize',()=>{
  const size={width:132,height:192};
  assert.deepEqual(clampCharacter({x:-300,y:-40},{width:1280,height:720},size),{x:8,y:8});
  assert.deepEqual(clampCharacter({x:2000,y:2000},{width:1280,height:720},size),{x:1140,y:520});
  const resized=clampCharacter({x:1140,y:520},{width:390,height:844},{width:96,height:144});
  assert.deepEqual(resized,{x:286,y:520});
  for(const p of [{x:400,y:-10},{x:-40,y:2000},{x:210,y:400}]) {
    const bounded=clampCharacter(p,{width:390,height:844},{width:96,height:144});
    assert.ok(bounded.x>=8&&bounded.x+96<=382);
    assert.ok(bounded.y>=8&&bounded.y+144<=836);
  }
});

test('automatic walking travels out and back in the same small area, with standing pauses at both ends',()=>{
  assert.deepEqual(walkPosition(0,96),{offset:0,direction:1,walking:true});
  assert.deepEqual(walkPosition(2000,96),{offset:48,direction:1,walking:true});
  assert.deepEqual(walkPosition(5000,96),{offset:96,direction:1,walking:false});
  assert.deepEqual(walkPosition(8000,96),{offset:48,direction:-1,walking:true});
  assert.deepEqual(walkPosition(11000,96),{offset:0,direction:-1,walking:false});
  assert.deepEqual(walkPosition(12000,96),walkPosition(0,96));
  for(let ms=0;ms<60000;ms+=73){const p=walkPosition(ms,68);assert.ok(p.offset>=0&&p.offset<=68);}
  assert.equal(walkPosition(2000,0).walking,false);
});

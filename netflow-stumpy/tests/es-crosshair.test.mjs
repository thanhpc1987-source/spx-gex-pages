import {test} from 'node:test';
import assert from 'node:assert/strict';
import {miniBasis,esEquivalent} from '../es-crosshair.mjs';
test('calibration computes the positive or negative mini basis and reuses it at the cursor',()=>{
  const basis=miniBasis(7318.5,731);
  assert.equal(basis,8.5);
  assert.equal(esEquivalent(732,basis),7328.5);
  assert.equal(miniBasis(7300,731),-10);
  assert.equal(esEquivalent(732,-10),7310);
});
test('missing live SPY or invalid input must not change the saved basis',()=>{
  for(const price of [null,undefined,NaN,0,-1,Infinity]){
    assert.equal(miniBasis(7318.5,price),null);
    assert.equal(miniBasis(price,731),null);
  }
});

const {test} = require("node:test")
const assert = require("node:assert/strict")
const {readFileSync} = require("node:fs")
const {join} = require("node:path")

// Run the actual part bodies without booting a browser or the unfinished runtime.
function space(sizes) {
 const action = (name, arg) => new Function("thisMix","thisDomain","define","warn","__error",arg,
  readFileSync(join(__dirname,"src/parts/abstract/a-mix",name+".js"),"utf8"))
 const factor = label => ({
  label, rid: -1n,
  modelFromRID: Number, modelToRID: n => n === null ? -1n : BigInt(n),
  distributeRID(rid) { this.rid = rid }
 })
 const metaspace = {...factor("metaspace"), cardinality:BigInt(sizes.length)}
 const slots = {...factor("slots"),computeCardinality: i=>sizes[i]}
 const active = {...factor("active"),computeCardinality: i=>i === 0 ? -1n : 2n}
 const mix = {
  metaspace, slots, active, updateRID(rid) { this.rid = rid },
  *[Symbol.iterator]() { yield metaspace; yield slots; yield active }
 }
 function define(target, descriptors) {
  for (const [key,value] of Object.entries(descriptors))
   target[key] = value.lazy ? value.lazy.call(target) : value.value
 }
 const bind = (name,arg="RID_IN") => action(name,arg).bind(null,mix,mix,define,()=>{},Error)
 bind("build")()
 mix.splitMetaspace = bind("metaspace-split")
 mix.decode = bind("RID-model-from")
 mix.encode = bind("RID-model-to","MODEL")
 mix.distribute = bind("RID-distribute")
 return mix
}

test("mix round trips across five planes, repeated bit depths and hidden planes",()=>{
 for (const sizes of [[1n,2n,3n,4n,5n],[1n,0n,1n,0n,0n,3n,1n,1n,1n,1n,1n,1n]]) {
  const m=space(sizes)
  let rid=0n
  for (const [i,size] of sizes.entries()) {
   for (let n=0n;n<size*(i===0?1n:2n);n++,rid++) {
    const value=m.decode(rid)
    assert.equal(value.metaspace,i)
    assert.equal(m.encode(value),rid)
    m.distribute(rid)
    assert.equal(m.active.rid,i===0?-1n:n/size)
    assert.equal(m.slots.rid,n%size)
   }
  }
  assert.equal(rid,m.cardinality)
  m.distribute(0n)
  assert.equal(m.active.rid,-1n)
  assert.throws(()=>m.encode({metaspace:0,active:0}),/disabled/)
  m.distribute(-1n)
  assert.equal(m.metaspace.rid,-1n)
  assert.equal(m.slots.rid,-1n)
 }
})

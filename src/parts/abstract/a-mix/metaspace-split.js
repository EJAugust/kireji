if (RID_IN < 0n) return -1n
if (!thisMix.metaspace || thisMix.metaspace.cardinality === 1n) return 0n

// A bit-depth hint can miss by several planes when sizes grow slowly.
// Equal offsets are hidden planes. Choose the last offset <= RID_IN.
const offsets = thisMix.metaOffsets
const hint = thisMix.guideTable[RID_IN.toString(2).length]
if (hint !== undefined && offsets[hint] <= RID_IN &&
    (offsets[hint + 1n] === undefined || RID_IN < offsets[hint + 1n]))
 return hint

let lo = 0, hi = offsets.length
while (lo + 1 < hi) {
 const mid = Math.floor((lo + hi) / 2)
 if (offsets[mid] <= RID_IN) lo = mid
 else hi = mid
}
return BigInt(lo)

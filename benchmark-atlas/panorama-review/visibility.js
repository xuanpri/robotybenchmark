// If smoke is physically absent, assess whether the corresponding clear exit is in view.
export function visibleCounts(row){
 return row.targets.map((pixels,i)=>i>0&&row.smoke?.[i-1]===0?row.exitPixels[i-1]:pixels)
}
export function belowFloor(row){
 return row.total<32||visibleCounts(row).some(pixels=>pixels<12)
}

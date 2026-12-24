import * as previous from '../sets-v4/runner'
const revision=id=>id.startsWith('46-')?'blade-approach':['12','17'].includes(id.slice(0,2))?'parallel-lanes':false
export const session=(id,seed)=>previous.session(id,seed,revision(id))
export const oracle=(id,seed)=>previous.oracle(id,seed,revision(id))
export const replay=(id,seed,plan)=>previous.replay(id,seed,plan,revision(id))

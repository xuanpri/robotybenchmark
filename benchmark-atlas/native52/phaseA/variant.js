import {adapt as original} from './unmodified'
import {adapt as updated} from './candidate'
import choices from './choices.json'
export const adapt=(r,s,n)=>(choices.includes(s)?updated:original)(r,s,n)

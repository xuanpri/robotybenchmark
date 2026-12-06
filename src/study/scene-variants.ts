import {defaults,type Config} from '../sim/config'

const perimeter=[
  {id:'north',box:[0,0,24,.48]},{id:'south',box:[0,15.52,24,16]},
  {id:'west',box:[0,.48,.48,15.52]},{id:'east',box:[23.52,.48,24,15.52]},
] as Config['room']['walls']

export function scene2():Config{
  const c=defaults();c.robotCount=1;c.visionRange=6;c.visionDegrees=110;c.playerRange=7;c.phaseJitter=0
  c.room={width:24,depth:16,spawn:[1.5,8],exit:[21.5,2],exitRadius:.64,walls:[...perimeter,
    {id:'north-west-bank',box:[2.3,2.5,7.4,3.45]},
    {id:'central-north-stem',box:[10.4,2.1,11.35,6.65]},
    {id:'central-spine',box:[7.7,7.25,14.5,8.2]},
    {id:'central-south-stem',box:[10.4,8.2,11.35,11.15]},
    {id:'south-west-elbow',box:[3.1,10.2,4.05,14.1]},
    {id:'south-west-foot',box:[4.05,13.15,8.1,14.1]},
    {id:'east-baffle',box:[18.1,7.1,22.4,8.05]},
    {id:'east-south-bank',box:[17.5,11.8,21.8,12.75]},
  ]}
  c.patrols=[{id:'R1',nodes:[[1.4,1.4],[15.8,1.4],[15.8,14.8],[1.4,14.8]],speed:1.3,pause:.25,turn:.45,phase:.08}]
  return c
}

export function scene3():Config{
  const c=defaults();c.robotCount=2;c.visionRange=5.5;c.visionDegrees=100;c.playerRange=7;c.phaseJitter=0
  c.room={width:24,depth:16,spawn:[1.5,13.8],exit:[21.4,2],exitRadius:.64,walls:[...perimeter,
    {id:'west-north-bank',box:[2.2,3.1,7.2,4.05]},
    {id:'west-mid-stem',box:[6.25,4.05,7.2,8.5]},
    {id:'mid-spine',box:[8.8,6.5,15.3,7.45]},
    {id:'mid-north-stem',box:[11.6,2.0,12.55,6.5]},
    {id:'mid-south-stem',box:[11.6,7.45,12.55,11.3]},
    {id:'south-bank',box:[5.1,11.3,12.55,12.25]},
    {id:'east-north-elbow',box:[16.4,3.0,17.35,8.6]},
    {id:'east-north-foot',box:[17.35,7.65,22.3,8.6]},
    {id:'east-south-bank',box:[15.2,12.0,21.2,12.95]},
  ]}
  c.patrols=[
    {id:'R1',nodes:[[3.1,5.2],[3.1,13.1]],speed:1.15,pause:.45,turn:.65,phase:.17},
    {id:'R2',nodes:[[14.2,1.3],[22.5,1.3]],speed:1.4,pause:.2,turn:.4,phase:.61},
  ]
  return c
}

export function scene4():Config{
  const c=scene2()
  c.robotCount=1;c.visionRange=5.2;c.visionDegrees=100;c.phaseJitter=0
  let randomState=4217
  const random=()=>{randomState=(Math.imul(randomState,1664525)+1013904223)>>>0;return randomState/2**32}
  const variants=[
    [[1.2,1.5],[8.5,1.5],[15.8,1.5],[15.8,5.8],[15.8,5.0],[15.8,10.0],[17.0,10.0],[17.0,14.8],[8.5,14.8],[1.2,14.8],[1.2,9.0],[4.8,9.0],[4.8,5.0],[1.2,5.0]],
    [[1.2,1.5],[15.8,1.5],[15.8,5.0],[15.8,10.0],[17.0,10.0],[17.0,14.8],[1.2,14.8],[1.2,9.0],[4.8,9.0],[4.8,5.0],[1.2,5.0]],
    [[1.2,14.8],[8.5,14.8],[17.0,14.8],[17.0,10.0],[15.8,10.0],[15.8,5.0],[15.8,1.5],[8.5,1.5],[1.2,1.5],[1.2,5.0],[4.8,5.0],[4.8,9.0],[1.2,9.0]],
  ]
  const route=variants[Math.floor(random()*variants.length)].map(point=>[...point] as [number,number])
  c.patrols=[{id:'R1',nodes:route,speed:1.35,pause:.2,turn:.35,phase:random()}]
  return c
}

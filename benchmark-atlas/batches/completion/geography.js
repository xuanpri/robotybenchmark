// Receiving counters, door returns and operating bays are dimensioned separately.
// Entries give fixture x/z, yaw, and the observation point in the clear aisle.
const sites={
 milk:[2.66,2.55,.28,-.48,1.86],coffee:[-2.98,1.62,-1.12,.47,2.17],
 ice:[2.80,1.96,.82,-.59,1.79],lift:[-2.30,2.96,-.50,.55,2.20],
 rail:[2.96,2.73,.37,-1.34,2.10],lock:[2.86,2.03,.95,-.78,2.53],
 press:[-2.86,2.16,-.64,.42,2.10],forge:[2.85,2.55,.45,-.33,1.95],
 arms:[.90,2.87,.24,-.55,1.76],gear:[-2.79,2.11,-.83,.49,2.03],
 orchard:[2.77,2.76,.48,-.69,1.96],shade:[-2.95,1.50,-1.12,.30,2.0],
 spray:[-2.92,1.94,-.71,.37,2.19],swing:[2.93,1.76,.98,-.45,2.04],
 pinball:[2.92,1.53,.98,-.78,2.29],bath:[2.74,2.91,.28,-.72,2.0],
 laundry:[-.57,3.10,-.31,.40,1.82],feeder:[2.58,2.42,.70,-.43,2.10],
 smoke:[-2.71,2.62,-.37,.60,2.38],garage:[2.58,2.36,.73,-.62,2.31],
 collapse:[-2.79,2.58,-.38,.62,2.23],power:[2.80,2.50,.66,-.57,1.90],
 pendulum:[-.88,2.90,-.50,.62,1.98],coaster:[2.85,1.81,1.08,-.62,2.38],
 fluid:[-2.92,2.28,-.81,.42,2.13],queue:[1.40,2.97,.68,-.80,2.10]
}
export function layout(k){
 const [x,z,yaw,ox,oz]=sites[k],c=Math.cos(yaw),s=Math.sin(yaw)
 const point=([a,y,b])=>[x+c*(a-2.86)+s*(b-2.98),y,z-s*(a-2.86)+c*(b-2.98)]
 return {here:[ox,0,oz],station:point([2.83,0,1.96]),point,yaw}
}

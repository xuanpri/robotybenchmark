export function pilotVersion(args){
  const flags=args.filter(a=>a.startsWith('--')&&a!=='--extra')
  if(!flags.length)return 1
  if(flags.length!==1||!/^--v[1-5]$/.test(flags[0]))throw Error('Choose one version from --v1 to --v5')
  return Number(flags[0].slice(3))
}

// The same five speeds complete the balanced eight-round panel on every layout.
// Seeds 15, 34, 22, 87 and 16 map to 3.1, 6.9, 5.8, 3.4 and 4.3 m/s.
export function pilotSeeds(args=process.argv.slice(3)){
  return args.includes('--extra') ? [15,34,22,87,16] : [0,1,2]
}

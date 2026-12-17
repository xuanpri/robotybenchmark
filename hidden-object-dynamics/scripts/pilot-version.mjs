export function pilotVersion(args){
  const flags=args.filter(a=>a.startsWith('--'))
  if(!flags.length)return 1
  if(flags.length!==1||!/^--v[1-5]$/.test(flags[0]))throw Error('Choose one version from --v1 to --v5')
  return Number(flags[0].slice(3))
}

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

export function pilotModel(defaultModel){
  const name=process.env.PILOT_MODEL??defaultModel
  if(!['gpt-6.2-sol','gpt-6.2-astra','gpt-6.3-astra'].includes(name))throw Error('Unsupported pilot model')
  return name
}

export function matchesModel(actual,requested){
  return actual===requested || (typeof actual==='string' && actual.startsWith(requested+'-') &&
    /^-\d{4}-\d{2}-\d{2}$/.test(actual.slice(requested.length)))
}

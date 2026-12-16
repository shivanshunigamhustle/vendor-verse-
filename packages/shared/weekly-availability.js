const DAYS = [['mon','Monday'],['tue','Tuesday'],['wed','Wednesday'],['thu','Thursday'],['fri','Friday'],['sat','Saturday'],['sun','Sunday']]
const blankRange = () => ({ start:'', end:'' })
const emptyWeek = () => Object.fromEntries(DAYS.map(([key]) => [key, { enabled:false, ranges:[] }]))

function weekFromSchedule(schedule) {
  const week = emptyWeek()
  for (const [key] of DAYS) {
    const ranges = schedule?.[key]
    if (Array.isArray(ranges) && ranges.length) week[key] = { enabled:true, ranges:ranges.map(range => ({ start:range.start, end:range.end })) }
  }
  return week
}

function scheduleFromWeek(week) {
  const schedule = {}, time = /^([01]\d|2[0-3]):[0-5]\d$/
  for (const [key, label] of DAYS) {
    const day = week[key]
    if (!day.enabled) { schedule[key] = []; continue }
    if (!day.ranges.length) return { error:`Add a time range for ${label} or mark the day unavailable.` }
    const ranges = day.ranges.map(range => ({ start:range.start.trim(), end:range.end.trim() }))
    if (ranges.some(range => !time.test(range.start) || !time.test(range.end) || range.start >= range.end)) return { error:`Enter valid 24-hour start and end times for ${label}; each range must end after it starts.` }
    ranges.sort((a,b) => a.start.localeCompare(b.start))
    if (ranges.some((range,index) => index > 0 && range.start < ranges[index - 1].end)) return { error:`Time ranges overlap on ${label}.` }
    schedule[key] = ranges
  }
  return { schedule }
}

function availabilityBody(model, timeZone, week, rule) {
  if (!model || !timeZone.trim()) return { error:'Choose an availability model and enter a time zone.' }
  const parsed = scheduleFromWeek(week)
  if (parsed.error) return parsed
  return { body:{ availabilityModel:model, timeZone:timeZone.trim(), weeklySchedule:parsed.schedule, ...(rule?.validFrom ? { validFrom:rule.validFrom } : {}), ...(rule?.validTo ? { validTo:rule.validTo } : {}) } }
}

function readAvailabilityRule(payload) {
  if (!payload || !Object.prototype.hasOwnProperty.call(payload, 'rule')) return { error:'Availability could not be read. Please reload.' }
  const rule = payload.rule
  if (rule === null) return { rule:null }
  const schedule = rule?.weeklySchedule
  if (!rule || typeof rule !== 'object' || typeof rule.availabilityModel !== 'string' || typeof rule.timeZone !== 'string' || !schedule || typeof schedule !== 'object' || Array.isArray(schedule)) return { error:'Availability could not be read. Please reload.' }
  if (Object.entries(schedule).some(([day, ranges]) => !DAYS.some(([key]) => key === day) || !Array.isArray(ranges) || ranges.some(range => !range || typeof range.start !== 'string' || typeof range.end !== 'string'))) return { error:'Availability could not be read. Please reload.' }
  if (scheduleFromWeek(weekFromSchedule(schedule)).error) return { error:'Availability could not be read. Please reload.' }
  return { rule }
}
export { DAYS, blankRange, emptyWeek, weekFromSchedule, scheduleFromWeek, availabilityBody, readAvailabilityRule }

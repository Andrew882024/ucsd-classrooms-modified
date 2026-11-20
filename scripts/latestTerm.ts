const BASE = 'https://act.ucsd.edu/scheduleOfClasses'

const response = await fetch(`${BASE}/scheduleOfClassesStudent.htm`)
if (!response.ok) {
  throw new Error(`UCSD term list returned HTTP ${response.status}`)
}

const html = await response.text()
const terms = Array.from(
  html.matchAll(/<option\s+value="((?:FA|WI|SP)\d{2})"/g),
  match => match[1]
)

for (const term of terms) {
  const departments = await fetch(
    `${BASE}/department-list.json?selectedTerm=${term}`
  )
  if (!departments.ok) continue
  const list = await departments.json()
  if (Array.isArray(list) && list.length > 0) {
    console.log(term)
    Deno.exit(0)
  }
}

throw new Error('UCSD did not publish any available standard quarter')

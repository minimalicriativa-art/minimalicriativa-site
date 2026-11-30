// Roda um arquivo SQL no banco da Minimali pela API de gerenciamento do Supabase.
//
//   node tools/rodar-sql.mjs supabase/migrations/<arquivo>.sql
//
// O token pessoal fica só na variável SUPABASE_ACCESS_TOKEN do Windows (nunca no projeto).
// Gere/revogue em supabase.com/dashboard/account/tokens.
import { readFileSync } from 'node:fs'

const PROJECT = 'hzexkztjbistmudgoqnr' // projeto "Minimali Site"
const token = process.env.SUPABASE_ACCESS_TOKEN
const file = process.argv[2]

if (!token) {
  console.error('Falta a variável SUPABASE_ACCESS_TOKEN no Windows.')
  process.exit(1)
}
if (!file) {
  console.error('Uso: node tools/rodar-sql.mjs <arquivo.sql>')
  process.exit(1)
}

const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT}/database/query`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: readFileSync(file, 'utf8') }),
})
const text = await res.text()
if (!res.ok) {
  console.error(`Erro ${res.status}: ${text}`)
  process.exit(1)
}
console.log(text.length > 4000 ? `${text.slice(0, 4000)}…` : text)

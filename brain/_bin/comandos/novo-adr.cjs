// O QUE É: gerador de propostas de decisão arquitetural (ADR).
// O QUE FAZ: encontra o próximo número na pasta de decisões e aplica
// o modelo oficial para criar um rascunho com proteção contra sobrescrita.
// QUEM USA: `brain.sh` na ação `adr`.
// COMO USAR: `./brain/brain.sh adr titulo-da-decisao`. Use letras minúsculas,
// números e hífens. Preencha o contexto, a proposta e `arquivos:` após criar a nota.

const fs = require('node:fs')
const path = require('node:path')
const vault = path.resolve(__dirname, '../..')
const slug = process.argv[2]
if (process.argv.length !== 3 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug || '') || slug.length > 80) {
  console.error('Uso: novo-adr.cjs titulo-da-decisao (minúsculas, números e hífens; até 80 caracteres)')
  process.exit(1)
}
try {
  const dir = path.join(vault, 'Projeto', 'Decisões')
  const last = Math.max(0, ...fs.readdirSync(dir).map((f) => Number(f.match(/^ADR-(\d+)/)?.[1] || 0)))
  const id = `ADR-${String(last + 1).padStart(3, '0')}`
  const filename = `${id} — ${slug}.md`
  const template = fs.readFileSync(path.join(vault, 'Nucleo/_Templates/ADR.md'), 'utf8')
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bahia' }).format(new Date())
  const content = template.replace(/^title:.*$/m, `title: "${id} — ${slug}"`)
    .replace(/^tipo:.*$/m, 'tipo: adr').replace(/^status:.*$/m, 'status: rascunho')
    .replace(/^atualizado:.*$/m, `atualizado: ${date}`)
    .replace('# ADR-NNN — Título', `# ${id} — ${slug}`)
    .replaceAll('{{NNN}}', id.slice(4)).replaceAll('{{Título}}', slug)
    .replaceAll('{{NOME}}', slug).replaceAll('{{DATA}}', date)
    .replaceAll('(../Autoalimentacao.md)', '(../Especificações/Autoalimentacao.md)')
  // O wrapper serializa a numeração; wx também recusa sobrescrita em invocação direta.
  fs.writeFileSync(path.join(dir, filename), content, { flag: 'wx' })
  console.log(`Decisão criada: brain/Projeto/Decisões/${filename}`)
  console.log('Preencha a decisão e arquivos: antes de registrar; mantenha proposta enquanto não decidida.')
} catch (error) {
  console.error(error.message)
  process.exit(1)
}

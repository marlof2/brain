// O QUE É: gerador de rascunhos de especificações contínuas.
// O QUE FAZ: localiza ou cria a pasta em `Projeto/Especificações/`, aplica
// o modelo oficial e grava o rascunho com proteção contra sobrescrita.
// QUEM USA: `brain.sh` na ação `nova`.
// COMO USAR: `./brain/brain.sh nova agendamentos disponibilidade`.
// Use letras, números e hífens nos dois argumentos. Depois, preencha origem,
// requisitos, critérios, evidências e `arquivos:`.

const fs = require('node:fs')
const path = require('node:path')
const vault = path.resolve(__dirname, '../..')
const [requestedDomain, name] = process.argv.slice(2)
const valid = (value) => typeof value === 'string' && /^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/.test(value) && value.length <= 80
if (process.argv.length !== 4 || !valid(requestedDomain) || !valid(name)) {
  console.error('Uso: ./brain/brain.sh nova dominio nome (letras, números e hífens; até 80 caracteres por segmento)')
  process.exit(1)
}
try {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bahia' }).format(new Date())
  const specRoot = path.join(vault, 'Projeto', 'Especificações')
  const normalize = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const matches = fs.readdirSync(specRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && normalize(entry.name) === normalize(requestedDomain))
    .map((entry) => entry.name)
  if (matches.length > 1) throw new Error('Domínio ambíguo; consolide as pastas existentes antes de gerar.')
  const domain = matches[0] || requestedDomain
  const target = path.join(specRoot, domain, `${name}.md`)
  const template = fs.readFileSync(path.join(vault, 'Nucleo', '_Templates', 'Especificacao.md'), 'utf8')
  const content = template.replaceAll('{{NOME}}', name).replaceAll('{{DOMINIO}}', domain)
    .replaceAll('{{DATA}}', date).replaceAll('{{ID}}', `${domain}/${name}`)
    .replace(/^title:.*$/m, `title: "${name}"`).replace(/^status:.*$/m, 'status: rascunho')
    .replace(/^atualizado:.*$/m, `atualizado: ${date}`)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  const realDir = fs.realpathSync(path.dirname(target))
  if (!realDir.startsWith(fs.realpathSync(path.join(vault, 'Projeto', 'Especificações')) + path.sep)) {
    throw new Error('Diretório fora de Especificações')
  }
  fs.writeFileSync(target, content, { flag: 'wx' })
  console.log(`Especificação criada: brain/Projeto/Especificações/${domain}/${name}.md`)
  console.log('Preencha requisitos, origem e evidências; rascunho não é requisito aprovado.')
} catch (error) {
  console.error(error.code === 'EEXIST' ? 'A especificação já existe; nenhum arquivo foi sobrescrito.' : error.message)
  process.exit(1)
}

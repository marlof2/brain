// O QUE É: registro da classificação de risco de uma mudança em caminhos sensíveis.
// O QUE FAZ: grava, num carimbo local e privado, o fluxo (standard ou critical),
// a justificativa com as verificações previstas ou feitas e os caminhos
// sensíveis cobertos (`criticos` em fontes-monitoradas.json). Pode ser feito no
// planejamento, antes de editar, informando os caminhos que serão alterados. O
// hook Stop usa a evidência de revisão enquanto todos os caminhos
// sensíveis alterados corresponderem à assinatura verificada; mudanças exigem nova
// classificação. A classificação segue Workflows por Risco: baixar um fluxo já
// declarado exige decisão do usuário. Não é aprovação nem revisão.
// QUEM USA: o agente, ao planejar uma mudança em caminho sensível.
// COMO USAR: `./brain/brain.sh classificar standard "justificativa" [caminho...]`.
// Sem caminhos, cobre os caminhos sensíveis já alterados no worktree.

const { workState, writeStamp } = require('../lib/lib-brain.cjs')
const fs = require('node:fs')
const path = require('node:path')

const ROOT = path.resolve(__dirname, '../../..')
const args = process.argv.slice(2)
const verified = args[0] === '--verificado'
if (verified) args.shift()
const [fluxo, justificativa = '', ...declared] = args
const usage = 'Uso: ./brain/brain.sh classificar [--verificado] standard|critical "justificativa e verificações (20 a 1000 caracteres)" [caminho...]'
if (!['standard', 'critical'].includes(fluxo) || justificativa.trim().length < 20 || justificativa.length > 1000 || (verified && declared.length)) {
  console.error(usage)
  process.exit(1)
}
if (declared.some(file => !file || path.isAbsolute(file) || file.split('/').includes('..'))) {
  console.error('Informe caminhos relativos à raiz do repositório.')
  process.exit(1)
}
const work = workState(ROOT, fs.readFileSync(0))
if (!work) {
  console.error('Brain: estado do Git indisponível; classificação não registrada.')
  process.exit(1)
}
const paths = verified ? work.critical : [...new Set([...declared, ...work.critical])].sort()
if (verified && (!paths.length || !work.criticalSignature)) {
  console.error('Brain: o diff sensível precisa estar presente, legível e sem conflitos para registrar a verificação.')
  process.exit(1)
}
if (!paths.length) {
  console.error('Nenhum caminho sensível alterado nem informado. Informe os caminhos que a mudança vai tocar.')
  process.exit(1)
}
const classification = { caminhos: paths, fluxo, justificativa: justificativa.trim() }
if (verified) classification.assinatura = work.criticalSignature
if (!writeStamp(ROOT, 'classificacao', classification)) {
  console.error('Brain: estado local indisponível; classificação não registrada.')
  process.exit(1)
}
console.log('Classificação registrada: ' + fluxo + ' para ' + paths.join(', ') + '.')
if (verified) console.log('Verificação vinculada ao estado sensível atual.')
else console.log('Após revisar o diff final, registre a verificação com classificar --verificado.')
console.log('Este registro pressupõe as aprovações e revisões aplicáveis.')

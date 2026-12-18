// Camada +18 do Shadow-bot.
// Os nomes dos comandos permanecem no menu para compatibilidade, mas este projeto
// não distribui pornografia, nudes ou material íntimo de pessoas reais.
const fs = require('fs');
const path = require('path');
const { menu18 } = require('../menus/menu');

const gifsAdultos = [
  'sensual-neon.gif',
  'rosas-sombrias.gif',
  'luzes-rubi.gif',
].map((nome) => path.join(__dirname, '../arquivos/gifs', nome));

const aliasesHentai = new Set(['gangbang', 'hentai', 'ass', 'bdsm', 'cuckold', 'blowjob', 'cum', 'comer', 'foder', 'sexo', 'transar', 'boquete', 'mamada', 'punheta', 'suruba']);
const photoCommands = new Set([
  'aline', 'alifox', 'alycia', 'aninha', 'belle', 'brenda', 'cami', 'carne', 'celestino',
  'clowniac', 'feh', 'giovanna', 'gotica', 'isa', 'isadora', 'lay', 'leticia', 'marina',
  'maru', 'meladinha', 'nath', 'nega', 'polonesa', 'princesa', 'rute', 'victoria'
]);
const videoCommands = new Set(['amador', 'porno', 'egirlvideo']);
for (let i = 1; i <= 12; i++) videoCommands.add(`only${i}`);

function respostaSegura(ctx) {
  const prefix = ctx.prefix || '!';
  return ctx.reply(
    `🔞 ${ctx.comando} — Shadow Garden\n\n` +
    'Este comando +18 está reservado para grupos de adultos, mas a distribuição de pornografia, nudes ou material íntimo de pessoas reais foi desativada.\n' +
    'Não compartilhe conteúdo sem consentimento e nunca envolva menores de idade.\n\n' +
    `Use ${prefix}menu18 para ver as regras e os comandos compatíveis.`
  );
}

const frases = {
  comer: ['puxou {alvo} pra bem perto e não deixou escapar', 'encurralou {alvo} com aquele olhar que dispensa palavras', 'pegou {alvo} de jeito e o clima pegou fogo'],
  foder: ['deixou {alvo} sem fôlego e pedindo mais', 'fez {alvo} perder a pose todinha', 'tirou {alvo} do sério do melhor jeito'],
  sexo: ['e {alvo} sumiram pra um cantinho só deles', 'chamou {alvo} pra perto e o resto virou história', 'e {alvo} deixaram o clima falar por eles'],
  transar: ['e {alvo} foram direto ao ponto, sem enrolação', 'puxou {alvo} pela cintura e não soltou mais', 'e {alvo} incendiaram a noite'],
  boquete: ['deixou {alvo} de joelhos e sem palavras', 'fez {alvo} esquecer até o próprio nome', 'deixou {alvo} implorando por mais'],
  mamada: ['deixou {alvo} sem ar e sem juízo', 'fez {alvo} perder o controle todinho', 'deixou {alvo} querendo repetir a dose'],
  punheta: ['deixou {alvo} na maior tentação', 'provocou {alvo} até não aguentar mais', 'fez {alvo} suar frio de vontade'],
  suruba: ['chamou {alvo} pra bagunça e ninguém ficou de fora', 'armou a maior confusão com {alvo} no meio', 'e {alvo} transformaram a noite em lenda'],
  gangbang: ['e a turma toda cercou {alvo}', 'juntou todo mundo em volta de {alvo}', 'fez {alvo} virar o centro das atenções'],
  hentai: ['mostrou pra {alvo} umas cenas bem safadas', 'chamou {alvo} pra ver um hentai juntinhos', 'deixou {alvo} vidrado na tela'],
  ass: ['não tirou os olhos de {alvo}', 'ficou babando em {alvo}', 'elogiou {alvo} do jeito mais safado'],
  bdsm: ['amarrou {alvo} e assumiu o controle', 'deixou {alvo} totalmente nas mãos dele', 'mandou em {alvo} sem pedir licença'],
  cuckold: ['ficou só olhando {alvo} se divertir', 'assistiu {alvo} de camarote, morrendo de ciúme', 'viu {alvo} com outro e ficou maluco'],
  blowjob: ['deixou {alvo} de boca aberta', 'fez {alvo} perder o fôlego', 'deixou {alvo} pedindo bis'],
  cum: ['deixou {alvo} todo melado de vontade', 'fez {alvo} chegar no limite', 'deixou {alvo} nas nuvens'],
};
const frasesGerais = ['provocou {alvo} até o clima esquentar', 'deixou {alvo} todo arrepiado', 'chamou {alvo} pra perto e o resto é segredo'];

async function send(ctx) {
  const disponiveis = gifsAdultos.filter((arquivo) => fs.existsSync(arquivo));
  if (!disponiveis.length) return respostaSegura(ctx);
  const arquivo = disponiveis[Math.floor(Math.random() * disponiveis.length)];
  const alvo = ctx.mentioned?.[0];
  let participantes = [];
  if (ctx.isGroup) { try { participantes = (await ctx.client.groupMetadata(ctx.from)).participants || []; } catch {} }
  const nomeDe = (jid) => {
    if (!jid) return null;
    const part = participantes.find((p) => [p.id, p.lid, p.jid, p.phoneNumber].includes(jid));
    const nome = part?.notify || part?.name || part?.verifiedName;
    return nome ? String(nome).trim() : null;
  };
  const quem = nomeDe(ctx.sender) || nomeDe(ctx.senderAlt) || ctx.pushname || 'Alguém';
  const quemAlvo = nomeDe(alvo) || 'você';
  const opcoes = frases[ctx.comando] || frasesGerais;
  const frase = opcoes[Math.floor(Math.random() * opcoes.length)].replace('{alvo}', `*${quemAlvo}*`);
  const caption = alvo
    ? `😈🔥 *${quem}* ${frase}!`
    : `😈🔥 *${quem}* entrou no clima do Shadow Garden!`;
  const mentions = [ctx.sender, alvo].filter(Boolean);
  await ctx.client.sendMessage(
    ctx.from,
    { video: fs.readFileSync(arquivo), gifPlayback: true, caption, mentions },
    { quoted: ctx.info }
  );
  return true;
}

module.exports = { menu18, aliasesHentai, photoCommands, videoCommands, send };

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
  comer: ['puxou {alvo} pela cintura, colou o corpo e sussurrou que hoje não tem escapatória', 'encurralou {alvo} na parede com aquele olhar faminto que já diz tudo', 'pegou {alvo} de jeito, mordeu o lábio e o clima virou incêndio'],
  foder: ['deixou {alvo} sem fôlego, perna tremendo e pedindo pra não parar', 'fez {alvo} perder a pose, o juízo e até o rumo de casa', 'tirou {alvo} do sério do jeito mais gostoso que existe'],
  sexo: ['e {alvo} sumiram pra um cantinho escuro e voltaram com cara de quem aprontou muito', 'chamou {alvo} pra perto, apagou a luz e o resto é segredo de Estado', 'e {alvo} deixaram a vergonha na porta e o desejo mandar em tudo'],
  transar: ['e {alvo} foram direto ao ponto, sem rodeio e sem piedade', 'puxou {alvo} pela cintura, grudou sem deixar espaço nem pro ar', 'e {alvo} incendiaram a noite até o vizinho reclamar'],
  boquete: ['deixou {alvo} de joelhos, olhar pra cima e zero palavras', 'fez {alvo} esquecer o nome, o endereço e a dignidade', 'deixou {alvo} implorando baixinho por mais um pouquinho'],
  mamada: ['deixou {alvo} sem ar, sem juízo e com vontade de repetir', 'fez {alvo} perder o controle todinho e ainda agradecer', 'deixou {alvo} mordendo o lábio querendo outra dose'],
  punheta: ['deixou {alvo} na tentação, suando frio e pedindo arrego', 'provocou {alvo} devagarinho até não aguentar mais segurar', 'fez {alvo} tremer só de imaginar o que vem depois'],
  suruba: ['chamou {alvo} pra bagunça e ninguém saiu inocente dessa', 'armou a maior confusão com {alvo} bem no meio do furacão', 'e {alvo} transformaram a noite numa lenda que ninguém pode contar'],
  gangbang: ['e a turma toda cercou {alvo} sem deixar rota de fuga', 'juntou todo mundo em volta de {alvo} e o clima explodiu', 'fez {alvo} virar o centro das atenções e das tentações'],
  hentai: ['mostrou pra {alvo} umas cenas tão safadas que até a tela corou', 'chamou {alvo} pra assistir juntinho, colado e sem piscar', 'deixou {alvo} vidrado, babando e querendo virar personagem'],
  ass: ['não tirou os olhos de {alvo} nem por um segundo, safado que só', 'ficou babando em {alvo} com cara de quem já imaginou tudo', 'elogiou {alvo} do jeito mais atrevido que a língua permite'],
  bdsm: ['amarrou {alvo}, assumiu o controle e mandou obedecer caladinho', 'deixou {alvo} totalmente nas mãos dele, rendido e arrepiado', 'mandou em {alvo} sem pedir licença e ainda cobrou um "sim, senhor"'],
  cuckold: ['ficou só olhando {alvo} se divertir, morrendo de ciúme e de tesão', 'assistiu {alvo} de camarote, babando e sofrendo gostoso', 'viu {alvo} com outro e ficou maluco de vontade'],
  blowjob: ['deixou {alvo} de boca aberta e sem fôlego pra reclamar', 'fez {alvo} perder o ar e pedir bis com o olhar', 'deixou {alvo} tremendo e implorando pra continuar'],
  cum: ['deixou {alvo} todo melado de vontade e sem forças', 'fez {alvo} chegar no limite e desabar nas nuvens', 'deixou {alvo} satisfeito, suado e querendo de novo'],
};
const frasesGerais = ['provocou {alvo} até o clima esquentar de um jeito perigoso', 'deixou {alvo} todo arrepiado e com a imaginação a mil', 'chamou {alvo} pra perto, sussurrou no ouvido e o resto é segredo'];

function gifCustom(comando) {
  try {
    const db = JSON.parse(fs.readFileSync(path.join(__dirname, '../database/gifs-custom.json'), 'utf8'));
    const item = db?.[comando];
    if (!item?.file) return null;
    const arq = path.join(__dirname, '../database/gifs-custom', path.basename(item.file));
    return fs.existsSync(arq) ? { ...item, path: arq } : null;
  } catch { return null; }
}

async function send(ctx) {
  const custom = gifCustom(ctx.comando);
  const disponiveis = gifsAdultos.filter((arquivo) => fs.existsSync(arquivo));
  if (!custom && !disponiveis.length) return respostaSegura(ctx);
  const arquivo = custom ? custom.path : disponiveis[Math.floor(Math.random() * disponiveis.length)];
  const alvo = ctx.mentioned?.[0];
  let participantes = [];
  if (ctx.isGroup) { try { participantes = (await ctx.client.groupMetadata(ctx.from)).participants || []; } catch {} }
  const numeroDe = (jid) => {
    if (!jid) return null;
    const part = participantes.find((p) => [p.id, p.lid, p.jid, p.phoneNumber].includes(jid));
    const candidatos = [part?.phoneNumber, part?.id, part?.jid, ctx.senderAlt, jid];
    for (const c of candidatos) {
      const m = String(c || '').match(/^(\d+)(?::\d+)?@s\.whatsapp\.net$/);
      if (m) return m[1];
    }
    const m = String(jid).match(/^(\d+)(?::\d+)?@s\.whatsapp\.net$/);
    return m ? m[1] : null;
  };
  const numQuem = numeroDe(ctx.sender) || numeroDe(ctx.senderAlt);
  const numAlvo = numeroDe(alvo);
  const quem = numQuem ? `@${numQuem}` : (ctx.pushname || 'Alguém');
  const quemAlvo = numAlvo ? `@${numAlvo}` : 'você';
  const opcoes = frases[ctx.comando] || frasesGerais;
  const frase = opcoes[Math.floor(Math.random() * opcoes.length)].replace('{alvo}', quemAlvo);
  const caption = alvo
    ? `😈🔥 ${quem} ${frase}!`
    : `😈🔥 ${quem} entrou no clima do Shadow Garden!`;
  const mentions = [ctx.sender, alvo].filter(Boolean);
  await ctx.client.sendMessage(
    ctx.from,
    custom && custom.type === 'image' ? { image: fs.readFileSync(arquivo), caption, mentions } : { video: fs.readFileSync(arquivo), gifPlayback: true, caption, mentions },
    { quoted: ctx.info }
  );
  return true;
}

module.exports = { menu18, aliasesHentai, photoCommands, videoCommands, send, gifCustom };

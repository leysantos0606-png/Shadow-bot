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

async function send(ctx) {
  const disponiveis = gifsAdultos.filter((arquivo) => fs.existsSync(arquivo));
  if (!disponiveis.length) return respostaSegura(ctx);
  const arquivo = disponiveis[Math.floor(Math.random() * disponiveis.length)];
  const alvo = ctx.mentioned?.[0];
  const rotulo = async (jid) => {
    if (!jid) return null;
    if (String(jid).endsWith('@s.whatsapp.net')) return '@' + String(jid).split('@')[0];
    if (ctx.isGroup) { try { const meta = await ctx.client.groupMetadata(ctx.from); const part = meta.participants.find((p) => p.id === jid || p.lid === jid); const fone = part?.phoneNumber || part?.jid; if (fone && String(fone).endsWith('@s.whatsapp.net')) return '@' + String(fone).split('@')[0]; } catch {} }
    return null;
  };
  const quem = await rotulo(ctx.senderAlt && String(ctx.senderAlt).endsWith('@s.whatsapp.net') ? ctx.senderAlt : ctx.sender);
  const quemAlvo = await rotulo(alvo);
  const caption = alvo
    ? `😈🔥 ${quem || ctx.pushname || 'Alguém'} ${ctx.comando} ${quemAlvo || 'você'}!`
    : `😈🔥 ${quem || ctx.pushname || 'Alguém'} ${ctx.comando}!`;
  const mentions = [ctx.sender, alvo].filter(Boolean);
  await ctx.client.sendMessage(
    ctx.from,
    { video: fs.readFileSync(arquivo), gifPlayback: true, caption, mentions },
    { quoted: ctx.info }
  );
  return true;
}

module.exports = { menu18, aliasesHentai, photoCommands, videoCommands, send };

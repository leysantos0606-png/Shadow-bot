const crypto=require('crypto');
const fs=require('fs');
const path=require('path');
const store=require('./store');
const menus=require('../menus/menu');
const tabela=require('../menus/tabela');
const comandos=require('../dados/comandos.json');
const advices=require('../dados/advices.json');
const pegadinhas=require('../dados/pegadinhas.json');
const wallpapers=require('../dados/wallpapers.json');
const adulto=require('../adulto');
const SET=new Set(comandos.map(c=>c.toLowerCase()));
const rnd=a=>a[Math.floor(Math.random()*a.length)];
// Interações com GIF normal padrão (nekos.best); dono pode trocar com !setgif
const INTERACOES={beijo:['kiss','💋','deu um beijo em'],tapa:['slap','👋','deu um tapa em'],chute:['kick','🦵','deu um chute em'],matar:['punch','💀','acabou com']};
const GIFS_DIR=path.join(__dirname,'..','database','gifs-custom');
function numeroDeJid(jid){const m=String(jid||'').match(/^(\d+)(?::\d+)?@/);return m?m[1]:''}
function ehDonoCtx(ctx){const dono=String(ctx.config?.numero_dono||'').replace(/\D/g,'');return !!dono&&(numeroDeJid(ctx.senderAlt)===dono||numeroDeJid(ctx.sender)===dono)}
const COMANDOS_GIF=new Set([...Object.keys(INTERACOES),...adulto.aliasesHentai,...adulto.photoCommands,...adulto.videoCommands]);
function alvoGif(args,prefix){const alvo=String(args?.[0]||'').toLowerCase().replace(new RegExp('^'+String(prefix||'!').replace(/[.*+?^${}()|[\]\\]/g,'\\$&')),'');return COMANDOS_GIF.has(alvo)?alvo:null}
function gifsCustom(){const db=store.load('gifs-custom',{});return db&&typeof db==='object'?db:{}}
function arquivoGifCustom(cmd){const item=gifsCustom()[cmd];if(!item?.file)return null;const arq=path.join(GIFS_DIR,path.basename(item.file));return fs.existsSync(arq)?{...item,path:arq}:null}

const pct=()=>Math.floor(Math.random()*101);
const frases={
 piadas:['Por que o livro foi ao médico? Porque tinha muitas páginas em branco.','O que o tomate foi fazer no banco? Tirar extrato.','Por que a vassoura chegou atrasada? Perdeu o ônibus da limpeza.'],
 cantadas:['Você não é Wi-Fi, mas senti a conexão.','Seu nome é Google? Porque você tem tudo que eu procuro.'],
 frasedeamor:['Amar é escolher a mesma pessoa todos os dias.','Seu sorriso é meu lugar favorito.'],
 frasesdeamor:['Amar é escolher a mesma pessoa todos os dias.','Seu sorriso é meu lugar favorito.'],
 frasebonita:['Que hoje seja leve, bonito e cheio de boas notícias.','Floresça onde a vida te plantar.'],
 frasecriativas:['Ideias boas nascem de coragem para tentar.','Crie o que você queria encontrar no mundo.'],
 motivacional:['Um passo por dia ainda é progresso.','Não pare até se orgulhar.'],
 indiretas:['Quem quer, arruma um jeito. Quem não quer, arruma desculpa.'],
 ansiedade:['Respira. Um problema de cada vez. Você não precisa resolver tudo hoje.'],
 deboche:['Calma, campeão. Nem tudo é sobre você.'],
 raiva:['Respira antes de responder. Raiva passa, print fica.'],
 recado:['Recado recebido e anotado.']
};
const menuMap={menu:'menu',menu18:'menu18',nsfw:'menu18',diversos:'diversos',menuff:'menuff',menubasico:'menubasico',menuadm:'adms',adms:'adms',menudono:'menudono',logos:'menulogos',menulogos:'menulogos',efeitosimg:'efeitos',efeitos:'efeitos',menupremium:'menuprem',menuprem:'menuprem',brincadeiras:'brincadeiras',menurpg:'rpgmenu',rpgmenu:'rpgmenu',animes:'animes',infodono:'infodono',menufig:'figurinhas',figurinhas:'figurinhas',downloads:'downloads',menusemprefixo:'semprefixo',semprefixo:'semprefixo',menulink:'menulink',alteradores:'alteradores',menupx:'menupx'};
async function fetchJson(url){const r=await fetch(url,{signal:AbortSignal.timeout(12000),headers:{'user-agent':'ShadowBot/1.0'}});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
async function fetchText(url){const r=await fetch(url,{signal:AbortSignal.timeout(12000),headers:{'user-agent':'Mozilla/5.0 ShadowBot'}});if(!r.ok)throw new Error('HTTP '+r.status);return r.text()}
function user(ctx){const db=store.load('rpg');const id=ctx.sender||'desconhecido';db[id]=db[id]||{nome:ctx.pushname||'Usuário',xp:0,level:1,moedas:1000,lastMine:0};return{db,id,u:db[id]}}
function saveUser(o){o.u.level=1+Math.floor((o.u.xp||0)/500);store.save('rpg',o.db)}
function getSharp(){try{return require('sharp')}catch{throw new Error('figurinha/logo indisponível no Termux sem o sharp — o resto do Shadow funciona normal')}}
async function imageText(ctx,texto,cor='#7c3aed'){
 const sharp=getSharp();const safe=String(texto||ctx.config.nomeBot).slice(0,60).replace(/[<>&"]/g,'');
 const svg=`<svg width="1024" height="1024"><rect width="100%" height="100%" fill="#0b0614"/><circle cx="512" cy="430" r="260" fill="${cor}" opacity=".35"/><text x="512" y="500" font-size="72" font-family="Arial" font-weight="bold" fill="white" text-anchor="middle">${safe}</text><text x="512" y="590" font-size="34" font-family="Arial" fill="#ddd" text-anchor="middle">SHADOW GARDEN</text></svg>`;
 const buf=await sharp(Buffer.from(svg)).png().toBuffer();
 return ctx.client.sendMessage(ctx.from,{image:buf,caption:'⚡ Shadow'},{quoted:ctx.info});
}
async function quotedBuffer(ctx){
 const q=ctx.info.message?.extendedTextMessage?.contextInfo?.quotedMessage;
 const msg=q||ctx.info.message;
 const type=Object.keys(msg||{}).find(k=>['imageMessage','videoMessage','stickerMessage','audioMessage'].includes(k));
 if(!type)return null;
 const downloadMediaMessage=ctx.downloadMediaMessage||require('@whiskeysockets/baileys').downloadMediaMessage;
 return{type,mime:msg[type]?.mimetype||'',buf:await downloadMediaMessage({key:ctx.info.key,message:msg},'buffer',{})};
}

// Downloads sem chave via yt-dlp (play/ytmp/tiktok/instagram/facebook/spotify etc)
const {execFile,spawn}=require('child_process');
const os=require('os');
let ytDlpPronto=null, downloadsAtivos=0; const filaDownloads=[];
function rodar(cmd,args,timeout=60000){return new Promise((resolve,reject)=>execFile(cmd,args,{timeout,killSignal:'SIGKILL',maxBuffer:4*1024*1024},(e,stdout,stderr)=>e?reject(Object.assign(new Error(String(stderr||stdout||e.message).trim().slice(-400)),{code:e.code,killed:e.killed})):resolve(String(stdout||''))))}
async function garantirYtDlp(ctx){
 if(ytDlpPronto)return ytDlpPronto;
 ytDlpPronto=(async()=>{
  try{await rodar('yt-dlp',['--version'],5000);return 'yt-dlp'}catch{}
  try{await rodar('python3',['-m','pip','install','-U','yt-dlp'],90000);await rodar('yt-dlp',['--version'],5000);return 'yt-dlp'}catch{}
  ytDlpPronto=null;throw new Error('INSTALAR');
 })();
 return ytDlpPronto;
}
function baixarComTitulo(bin,args,timeout,onTitulo){return new Promise((resolve,reject)=>{
 const filho=spawn(bin,args,{stdio:['ignore','pipe','pipe']});let out='',err='',titulo='',meta=null;
 const timer=setTimeout(()=>{try{filho.kill('SIGKILL')}catch{};reject(new Error('TIMEOUT'))},timeout);
 filho.stdout.on('data',d=>{out+=d;for(const linha of String(d).split('\n')){if(linha.startsWith('SHADOW_META:')&&!meta){const[a,b,c,d,e,f]=linha.slice(12).split('\t');titulo=(a||'').trim();meta={titulo,canal:b&&b!=='NA'?b:'',duracao:Number(c)||0,views:Number(d)||0,url:e&&e!=='NA'?e:'',thumb:f&&f!=='NA'?f:''};onTitulo?.(titulo)}}});
 filho.stderr.on('data',d=>{err=(err+d).slice(-2000)});
 filho.on('error',e=>{clearTimeout(timer);reject(e)});
 filho.on('close',code=>{clearTimeout(timer);code===0?resolve({out,titulo,meta}):reject(new Error(err.trim().slice(-400)||('yt-dlp saiu '+code)))});
})}
async function comVaga(fn){if(downloadsAtivos>=2)await new Promise(r=>filaDownloads.push(r));downloadsAtivos++;try{return await fn()}finally{downloadsAtivos--;filaDownloads.shift()?.()}}
const DL_AUDIO=new Set(['play','play1','play2','play3','play4','playlist','playmix','ytmp3','tiktokaudio','instagramaudio','twitteraudio','spotify','soundcloud','applemusic']);
const DL_VIDEO=new Set(['playvideo','ytmp4','tiktok','tiktok2','tiktok3','tiktok4','instagram','facebook','twittervideo']);
function erroPlay(e){
 const m=String(e?.message||e);
 if(m==='INSTALAR')return '🖤 *Shadow*\n❌ Falta o yt-dlp no Termux:\n`pkg install -y python ffmpeg && pip install -U yt-dlp`';
 if(m==='TIMEOUT')return '🖤 *Shadow*\n❌ Demorou demais e eu cancelei. Tenta de novo.';
 if(/Sign in to confirm|not a bot|LOGIN_REQUIRED/i.test(m))return '🖤 *Shadow*\n❌ O YouTube bloqueou essa busca agora. Tenta outro nome.';
 if(/Video unavailable|Private video|does not exist/i.test(m))return '🖤 *Shadow*\n❌ Não achei esse vídeo.';
 if(/max-filesize|File is larger/i.test(m))return '🖤 *Shadow*\n❌ Arquivo maior que 50 MB.';
 return '🖤 *Shadow*\n❌ Não consegui baixar. Tenta de novo.';
}
function cardPlay(titulo,audio,meta={}){const dur=Number(meta.duracao)||0;return [`${audio?'🎵':'🎬'} *${titulo}*`,meta.canal?`🎤 Canal: ${meta.canal}`:null,dur?`⏱️ Duração: ${Math.floor(dur/60)}:${String(Math.floor(dur%60)).padStart(2,'0')}`:null,meta.views?`👀 Views: ${Number(meta.views).toLocaleString('pt-BR')}`:null,meta.url?`🔗 ${meta.url}`:null,'🖤 _Shadow Garden_'].filter(Boolean).join('\n')}
async function baixarMidia(ctx,cmd,x){
 const query=String(x||'').trim();
 if(!query)return ctx.client.sendMessage(ctx.from,{text:`🖤 Use: ${ctx.prefix}${cmd} nome ou link`}),true;
 const ehUrl=/^https?:\/\//i.test(query);
 const soBusca=['spotify','applemusic'].includes(cmd);
 const alvo=(ehUrl&&!soBusca)?query:'ytsearch1:'+query;
 const audio=DL_AUDIO.has(cmd)||cmd==='ytdoc';
 return comVaga(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'shadow-dl-'));
  try{
   const bin=await garantirYtDlp(ctx);
   const formato=audio?'ba[ext=m4a]/ba[ext=mp3]/ba/b':'b[ext=mp4][height<=720][filesize<50M]/b[height<=720]/b';
   const {out,titulo,meta}=await baixarComTitulo(bin,['--no-playlist','--no-warnings','--max-filesize','50M','--socket-timeout','10','--retries','1','--fragment-retries','1','-f',formato,'-o',path.join(dir,'%(title).80s.%(ext)s'),'--print','before_dl:SHADOW_META:%(title)s\t%(channel,uploader)s\t%(duration)s\t%(view_count)s\t%(webpage_url)s\t%(thumbnail)s','--print','after_move:filepath','--no-simulate',alvo],90000);
   const arq=out.trim().split('\n').filter(l=>l&&!l.startsWith('SHADOW_META:')).pop();
   if(!arq||!fs.existsSync(arq))throw new Error('sem arquivo');
   if(fs.statSync(arq).size>50*1024*1024)throw new Error('max-filesize');
   const buf=fs.readFileSync(arq);const nome=path.basename(arq);const tituloFinal=(titulo||nome.replace(/\.[^.]+$/,'')).slice(0,80);
   if(cmd==='ytdoc')await ctx.client.sendMessage(ctx.from,{document:buf,fileName:nome,mimetype:'audio/mpeg',caption:cardPlay(tituloFinal,true,meta)});
   else if(audio){const card=cardPlay(tituloFinal,true,meta);let mandou=false;if(meta?.thumb){try{await ctx.client.sendMessage(ctx.from,{image:{url:meta.thumb},caption:card});mandou=true}catch{}}if(!mandou)await ctx.client.sendMessage(ctx.from,{text:card});await ctx.client.sendMessage(ctx.from,{audio:buf,mimetype:arq.endsWith('.mp3')?'audio/mpeg':arq.endsWith('.ogg')||arq.endsWith('.opus')||arq.endsWith('.webm')?'audio/ogg; codecs=opus':'audio/mp4',fileName:nome})}
   else await ctx.client.sendMessage(ctx.from,{video:buf,caption:cardPlay(tituloFinal,false,meta),mimetype:'video/mp4'});
   return true;
  }catch(e){await ctx.client.sendMessage(ctx.from,{text:erroPlay(e)});return true}
  finally{try{fs.rmSync(dir,{recursive:true,force:true})}catch{}}
 });
}

async function handle(ctx){
 const cmd=(ctx.comando||'').toLowerCase();const x=ctx.x||'';const args=ctx.args||[];
 if(!SET.has(cmd))return false;
 const reply=t=>ctx.reply(String(t));
 try{
  if(menuMap[cmd]&&menus[menuMap[cmd]]){
    const fn=menus[menuMap[cmd]];
    let txt;try{txt=fn(ctx.prefix,ctx.pushname,ctx.config.dono,ctx.config.nomeBot,'Não','Membro',ctx.sender,'Shadow')}catch{txt=fn(ctx.prefix,ctx.pushname,ctx.config.dono,ctx.config.nomeBot)}
    await ctx.client.sendMessage(ctx.from,{image:require('fs').readFileSync(require('path').join(__dirname,'../arquivos/menu-shadow-garden.jpg')),caption:txt},{quoted:ctx.info});
    return true;
  }
  if(['ajuda','comandos'].includes(cmd))return reply(`⚡ *Shadow* — ${comandos.length} comandos\nUse ${ctx.prefix}menu e os submenus. Lista completa em COMANDOS.md.`),true;
  if(adulto.photoCommands.has(cmd)||adulto.videoCommands.has(cmd)||adulto.aliasesHentai.has(cmd))return adulto.send(ctx);
  if(cmd==='bloqueados')return reply('Trava, stalk, CPF/CNPJ, console e spam em massa continuam bloqueados. O conteúdo +18 foi movido para o menu18.'),true;
  if(cmd==='tabela'||cmd==='gerarnick'||cmd==='gerarnick2')return reply(cmd==='tabela'?tabela:`✨ ${x||'Shadow'} 乂 ⚡`),true;
  if(frases[cmd])return reply(rnd(frases[cmd])),true;
  if(['ping','ping2'].includes(cmd))return reply(`🏓 Pong! ${Date.now()-ctx.startedAt}ms`),true;
  if(cmd==='responda')return reply('Olá! ⚡'),true;
  if(cmd==='info')return reply(`⚡ *Shadow*\nPrefixo: ${ctx.prefix}\nComandos: ${comandos.length}\nBase limpa + menus/comandos sanitizados.`),true;
  if(cmd.startsWith('dono')||cmd==='infodono')return reply(`👑 Dono: ${ctx.config.dono}${ctx.config.numero_dono?'\n📱 '+ctx.config.numero_dono:''}`),true;
  if(cmd==='wallpaper'||cmd.startsWith('wallpaper')||cmd==='galaxywallpaper')return ctx.client.sendMessage(ctx.from,{image:{url:rnd(wallpapers)},caption:'🖼️ Wallpaper Shadow'},{quoted:ctx.info}),true;
  if(cmd==='pegadinha')return reply('😂 '+rnd(pegadinhas)),true;
  if(cmd==='conselho'||cmd==='advices')return reply(rnd(advices.biblicalAdvice||['Respire e siga um passo de cada vez.'])),true;
  if(cmd==='calcular'||cmd==='ensina'){
    if(!/^[0-9+\-*/().\s%]+$/.test(x))return reply('Use só números e + - * / ( ).'),true;
    const v=Function('"use strict";return('+x+')')();return reply(`🧮 ${x} = ${v}`),true;
  }
  if(cmd==='raizquadrada'){const n=parseFloat(x.replace(/[^0-9.]/g,''));return reply(isNaN(n)?'Informe um número.':`√${n} = ${Math.sqrt(n)}`),true}
  if(cmd==='bhaskara'){
    const m=x.replace(/\s/g,'').match(/^(-?\d+(?:\.\d+)?)x[²2]([+-]\d+(?:\.\d+)?)x([+-]\d+(?:\.\d+)?)=0$/);
    if(!m)return reply('Formato: !bhaskara 2x²+4x+2=0'),true;
    const[a,b,c]=m.slice(1).map(Number),d=b*b-4*a*c;
    return reply(d<0?'Sem raízes reais.':`Δ=${d}\nx1=${(-b+Math.sqrt(d))/(2*a)}\nx2=${(-b-Math.sqrt(d))/(2*a)}`),true;
  }
  if(cmd==='gerarsenha')return reply('🔐 '+crypto.randomBytes(12).toString('base64url')),true;
  if(cmd==='dados'||cmd==='dado')return reply('🎲 '+(1+Math.floor(Math.random()*6))),true;
  if(cmd==='caracoroa')return reply('🪙 '+rnd(['Cara','Coroa'])),true;
  if(cmd==='ship')return reply(`💘 Compatibilidade: ${pct()}%`),true;
  if(cmd.startsWith('rank')||cmd.startsWith('chance')||cmd==='gay'||cmd==='corno'||cmd==='bebado'||cmd==='feio')return reply(`📊 ${cmd}: ${pct()}%`),true;
  if(cmd==='ppt'){
    const escolha=(args[0]||'').toLowerCase();const bot=rnd(['pedra','papel','tesoura']);
    if(!['pedra','papel','tesoura'].includes(escolha))return reply('Use: !ppt pedra|papel|tesoura'),true;
    const win=(escolha==='pedra'&&bot==='tesoura')||(escolha==='papel'&&bot==='pedra')||(escolha==='tesoura'&&bot==='papel');
    return reply(`Você: ${escolha}\nShadow: ${bot}\n${escolha===bot?'Empate!':win?'Você venceu!':'Shadow venceu!'}`),true;
  }
  if(['perfil','minhacarteira','banco','bancos','leveling','ativo'].includes(cmd)){const o=user(ctx);return reply(`👤 ${o.u.nome}\n⭐ Nível ${o.u.level} · XP ${o.u.xp}\n🪙 Moedas ${o.u.moedas}`),true}
  if(['minerar','pescaria','cassino','assaltar','trabalhar'].includes(cmd)){
    const o=user(ctx);const now=Date.now();
    if(now-(o.u.lastMine||0)<60000)return reply('⏳ Espera 1 minuto pra farmar de novo.'),true;
    o.u.lastMine=now;const ganho=cmd==='cassino'?(Math.random()<.45?300:-150):50+Math.floor(Math.random()*250);
    o.u.moedas=Math.max(0,o.u.moedas+ganho);o.u.xp+=20;saveUser(o);
    return reply(`${ganho>=0?'🪙 Ganhou':'💸 Perdeu'} ${Math.abs(ganho)} moedas. Saldo: ${o.u.moedas}`),true;
  }
  if(cmd==='cep'||cmd==='cep2'){const cep=x.replace(/\D/g,'');const d=await fetchJson('https://viacep.com.br/ws/'+cep+'/json/');return reply(d.erro?'CEP não encontrado.':`📍 ${d.logradouro}, ${d.bairro}\n${d.localidade}/${d.uf} · ${d.cep}`),true}
  if(cmd==='ddd'||cmd==='listaddd'){const d=await fetchJson('https://brasilapi.com.br/api/ddd/v1/'+x.replace(/\D/g,''));return reply(`📞 DDD ${x}: ${d.state}\n${(d.cities||[]).slice(0,20).join(', ')}`),true}
  if(cmd==='cotacao'){const d=await fetchJson('https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,BTC-BRL');return reply(Object.values(d).map(v=>`${v.code}/${v.codein}: R$ ${Number(v.bid).toFixed(2)}`).join('\n')),true}
  if(cmd==='clima'||cmd==='clima2'){
    const g=await fetchJson('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(x||'São Paulo')+'&count=1&language=pt');
    const p=g.results?.[0];if(!p)return reply('Cidade não encontrada.'),true;
    const w=await fetchJson(`https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`);
    return reply(`🌤️ ${p.name}/${p.admin1||''}\n${w.current.temperature_2m}°C · umidade ${w.current.relative_humidity_2m}% · vento ${w.current.wind_speed_10m} km/h`),true;
  }
  if(cmd==='pokemon'){const d=await fetchJson('https://pokeapi.co/api/v2/pokemon/'+encodeURIComponent((x||'pikachu').toLowerCase()));return ctx.client.sendMessage(ctx.from,{image:{url:d.sprites.other['official-artwork'].front_default},caption:`⚡ ${d.name} · altura ${d.height/10}m · peso ${d.weight/10}kg`},{quoted:ctx.info}),true}
  if(cmd==='cat'){const d=await fetchJson('https://api.thecatapi.com/v1/images/search');return ctx.client.sendMessage(ctx.from,{image:{url:d[0].url},caption:'🐱'}, {quoted:ctx.info}),true}
  if(cmd==='dog'){const d=await fetchJson('https://dog.ceo/api/breeds/image/random');return ctx.client.sendMessage(ctx.from,{image:{url:d.message},caption:'🐶'},{quoted:ctx.info}),true}
  if(cmd==='traduzir'){const d=await fetchJson('https://api.mymemory.translated.net/get?q='+encodeURIComponent(x)+'&langpair=en|pt');return reply(d.responseData.translatedText),true}
  if(cmd==='feriados'){const ano=x.replace(/\D/g,'')||new Date().getFullYear();const d=await fetchJson('https://brasilapi.com.br/api/feriados/v1/'+ano);return reply(d.map(f=>`${f.date} — ${f.name}`).join('\n')),true}
  if(cmd==='ytsearch'||cmd==='ytsearch2'||cmd==='pesquisaytb'||cmd==='pesquisa'){
    const html=await fetchText('https://www.youtube.com/results?search_query='+encodeURIComponent(x));
    const ids=[...new Set([...html.matchAll(/"videoId":"([\w-]{11})"/g)].map(m=>m[1]))].slice(0,5);
    return reply(ids.length?ids.map((id,i)=>`${i+1}. https://youtu.be/${id}`).join('\n'):'Nada encontrado.'),true;
  }
  if(cmd==='googlesearch')return reply('🔎 https://www.google.com/search?q='+encodeURIComponent(x)),true;
  if(cmd==='noticias')return reply('📰 https://news.google.com/search?q='+encodeURIComponent(x)+'&hl=pt-BR'),true;
  if(['sticker','fsticker','autosticker'].includes(cmd)){
    const q=await quotedBuffer(ctx);if(!q)return reply('Marque uma imagem/vídeo com o comando.'),true;
    const sharp=getSharp();const buf=await sharp(q.buf).resize(512,512,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).webp().toBuffer();
    return ctx.client.sendMessage(ctx.from,{sticker:buf},{quoted:ctx.info}),true;
  }
  if(['toimg','togif'].includes(cmd)){
    const q=await quotedBuffer(ctx);if(!q)return reply('Marque uma figurinha.'),true;
    const sharp=getSharp();const buf=await sharp(q.buf).png().toBuffer();
    return ctx.client.sendMessage(ctx.from,{image:buf,caption:'🖼️ Shadow'},{quoted:ctx.info}),true;
  }
  if(cmd.startsWith('attp')||cmd==='ttp'||cmd.includes('logo')||cmd.startsWith('plaq')||['neon','glitch','glitter','galaxy','blood','horror','zombie','frozen','steel','royal'].includes(cmd)){
    await imageText(ctx,x||cmd);return true;
  }
  if(['desfoque','pixelate','jail','rip','wanted','blur'].includes(cmd)||cmd.startsWith('efeito')){
    const q=await quotedBuffer(ctx);if(!q)return reply('Marque uma imagem.'),true;
    const sharp=getSharp();let img=sharp(q.buf);
    if(cmd==='desfoque')img=img.blur(12);else if(cmd==='pixelate')img=img.resize(64,64).resize(512,512,{kernel:'nearest'});else img=img.grayscale();
    return ctx.client.sendMessage(ctx.from,{image:await img.png().toBuffer(),caption:'🎨 Shadow'},{quoted:ctx.info}),true;
  }
  // Administração segura
  const adminCmds=['ban','kick','promover','rebaixar','abrirgp','fechargp','fechar-gp','linkgp','grupoinfo','grupo','regrasgp','bemvindo','bemvindo2','antilinkgp','antilinkhard','antipalavrao','antipalavrão','antifake','antiimg','antivideo','antiaudio','antisticker','antidoc','anticontato','antiloc','anticatalogo','antinotas','antiliga','antiligaR'.toLowerCase(),'so_adm','mute','desmute','mutados'];
  if(adminCmds.includes(cmd)){
    if(!ctx.isGroup)return reply('Só em grupo.'),true;
    const meta=await ctx.client.groupMetadata(ctx.from);
    const me=ctx.client.user?.id?.split(':')[0]+'@s.whatsapp.net';
    const isAdmin=meta.participants.some(p=>p.id===ctx.sender&&p.admin);
    const botAdmin=meta.participants.some(p=>p.id===me&&p.admin);
    const target=ctx.mentioned?.[0];
    if(['ban','kick','promover','rebaixar'].includes(cmd)){
      if(!isAdmin)return reply('Só admin.'),true;
      if(!botAdmin)return reply('Preciso ser admin.'),true;
      if(!target)return reply('Marque a pessoa.'),true;
      const action=cmd==='promover'?'promote':cmd==='rebaixar'?'demote':'remove';
      await ctx.client.groupParticipantsUpdate(ctx.from,[target],action);
      return reply('✅ Feito.'),true;
    }
    if(['abrirgp','fechargp','fechar-gp'].includes(cmd)){
      if(!isAdmin||!botAdmin)return reply('Precisa admin (você e o bot).'),true;
      await ctx.client.groupSettingUpdate(ctx.from,cmd==='abrirgp'?'not_announcement':'announcement');
      return reply(cmd==='abrirgp'?'🔓 Grupo aberto.':'🔒 Grupo fechado.'),true;
    }
    if(cmd==='linkgp'){if(!botAdmin)return reply('Preciso ser admin.'),true;const code=await ctx.client.groupInviteCode(ctx.from);return reply('https://chat.whatsapp.com/'+code),true}
    if(['grupoinfo','grupo'].includes(cmd))return reply(`👥 ${meta.subject}\nMembros: ${meta.participants.length}\nDescrição: ${meta.desc||'-'}`),true;
    const db=store.load('grupos');db[ctx.from]=db[ctx.from]||{};db[ctx.from][cmd]=!/off|0/.test(x);store.save('grupos',db);
    return reply(`✅ ${cmd}: ${db[ctx.from][cmd]?'ligado':'desligado'}`),true;
  }
  if(cmd.startsWith('anti')){const db=store.load('grupos');db[ctx.from]=db[ctx.from]||{};db[ctx.from][cmd]=!/off|0/.test(x);store.save('grupos',db);return reply(`🛡️ ${cmd}: ${db[ctx.from][cmd]?'ligado':'desligado'}`),true}
  if(cmd.startsWith('filme')||cmd.startsWith('serie')||cmd.startsWith('jogo')||cmd.startsWith('app')){
    return reply(`🎬 ${cmd}${x?': '+x:''}\nBusca: https://www.google.com/search?q=${encodeURIComponent((x||cmd)+' assistir')}`),true;
  }
  if(DL_AUDIO.has(cmd)||DL_VIDEO.has(cmd)||cmd==='ytdoc')return baixarMidia(ctx,cmd,x);
  if(['dorama','aptoide','aptoidelink','happymod','playstore','playstore2'].includes(cmd)){
    const loja=cmd.startsWith('playstore')?'https://play.google.com/store/search?q=':cmd==='dorama'?'https://www.google.com/search?q=':'https://www.google.com/search?q=';
    return reply('🔎 '+loja+encodeURIComponent(x||cmd)),true;
  }
  if(['chatgpt','chatgpt2','chatgpt3','meta','fotoia','fotoia2','gptvoz','simi'].includes(cmd)){
    if(!ctx.config.apiKeys?.openai&&!ctx.config.apiKeys?.gemini)return reply(`🤖 ${cmd} precisa de apiKeys.openai ou apiKeys.gemini no config.json.`),true;
    return reply('IA configurada: chave detectada no config.'),true;
  }
  if(cmd.startsWith('figu')||cmd==='gura'||cmd==='emojimix'||cmd==='amongsticker'){
    return ctx.client.sendMessage(ctx.from,{image:{url:rnd(wallpapers)},caption:`🖼️ ${cmd} — marque uma imagem e use ${ctx.prefix}sticker para virar figurinha.`},{quoted:ctx.info}),true;
  }
  if(cmd.startsWith('euamor_')||cmd.startsWith('interesses_')||cmd.startsWith('saude_')){
    return reply(`💬 ${cmd.replace(/_/g,' ')}: ${pct()}% de afinidade hoje.`),true;
  }

  // Restaurados seguros do Shadow
  const animeSeguro={waifu:'Waifu',erza:'Erza',elaina:'Elaina',hinata:'Hinata',yotsuba:'Yotsuba',shinomiya:'Shinomiya',yumeko:'Yumeko',kotori:'Kotori',mikasa:'Mikasa',akiyama:'Akiyama',shina:'Shina',shinka:'Shinka'};
  if(animeSeguro[cmd])return ctx.client.sendMessage(ctx.from,{image:{url:rnd(wallpapers)},caption:`🌸 ${animeSeguro[cmd]} — arte anime não adulta do Shadow Garden`},{quoted:ctx.info}),true;
  if(cmd==='marcar'){
    const alvo=ctx.mentioned?.[0]||ctx.sender;
    return ctx.client.sendMessage(ctx.from,{text:`📌 @${String(alvo).split('@')[0]}${x?' — '+x.replace(/@\d+/g,'').trim():''}`,mentions:[alvo]},{quoted:ctx.info}),true;
  }
  if(cmd==='marcar2'){
    if(!ctx.isGroup)return reply('Só em grupo.'),true;
    const meta=await ctx.client.groupMetadata(ctx.from);
    const adms=meta.participants.filter(p=>p.admin).slice(0,10).map(p=>p.id);
    if(!adms.length)return reply('Nenhum admin encontrado.'),true;
    return ctx.client.sendMessage(ctx.from,{text:'👑 Admins: '+adms.map(a=>'@'+a.split('@')[0]).join(' '),mentions:adms},{quoted:ctx.info}),true;
  }
  if(cmd==='cobrar'){
    const alvo=ctx.mentioned?.[0];
    const valor=x.replace(/@\d+/g,'').trim();
    if(!alvo)return reply(`Use: ${ctx.prefix}cobrar @pessoa valor/motivo`),true;
    return ctx.client.sendMessage(ctx.from,{text:`💸 @${String(alvo).split('@')[0]}, cobrança${valor?': '+valor:''}. Bora acertar?`,mentions:[alvo]},{quoted:ctx.info}),true;
  }
  if(cmd==='operadora'){
    const digitos=x.replace(/\D/g,'');const ddd=digitos.length>=10?digitos.slice(digitos.startsWith('55')?2:0,(digitos.startsWith('55')?2:0)+2):digitos.slice(0,2);
    if(ddd.length<2)return reply(`Use: ${ctx.prefix}operadora 11999999999`),true;
    const d=await fetchJson('https://brasilapi.com.br/api/ddd/v1/'+ddd);
    return reply(`📞 DDD ${ddd}: ${d.state}\nOperadora não dá pra confirmar só pelo número por causa da portabilidade.`),true;
  }
  if(cmd==='print'){
    const q=await quotedBuffer(ctx);
    if(q&&q.type==='imageMessage')return ctx.client.sendMessage(ctx.from,{image:q.buf,caption:'📸 Print Shadow'},{quoted:ctx.info}),true;
    await imageText(ctx,x||'Shadow');return true;
  }
  if(cmd==='gethtml'){
    let u;try{u=new URL(x)}catch{return reply(`Use: ${ctx.prefix}gethtml https://exemplo.com`),true}
    const host=u.hostname.toLowerCase();
    if(!['http:','https:'].includes(u.protocol)||host==='localhost'||host.endsWith('.local')||/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|::1$)/.test(host))return reply('URL pública http/https apenas.'),true;
    const html=(await fetchText(u.href)).slice(0,200000);
    const titulo=(html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]||'sem título').trim().slice(0,200);
    return reply(`🌐 ${u.hostname}\nTítulo: ${titulo}\nHTML recebido: ${html.length} caracteres (conteúdo não executado).`),true;
  }
  if(cmd==='simih'||cmd==='simih2'){
    const respostas=['Entendi. Me conta mais.','Hmm, faz sentido.','Shadow ouviu. E aí, qual o próximo passo?','Boa. Quer que eu ajude com isso?'];
    return reply('💬 '+rnd(respostas)),true;
  }
  if(cmd==='youtubetalk'){
    if(!x)return reply(`Use: ${ctx.prefix}youtubetalk nome do canal`),true;
    return reply('▶️ https://www.youtube.com/results?search_query='+encodeURIComponent(x)+'&sp=EgIQAg%253D%253D'),true;
  }
  // GIF personalizado das interações (igual Sants): só dono muda/apaga
  if(cmd==='setgif'||cmd==='delgif'||cmd==='listagifs'){
    if(cmd==='listagifs'){
      const custom=gifsCustom();
      const linhas=[...COMANDOS_GIF].map(c=>`${ctx.prefix}${c} — ${custom[c]?'personalizado 🎬':'padrão'}`);
      return reply('🎬 *GIFs dos comandos*\n'+linhas.join('\n')+`\n\nTrocar (dono): cite um GIF/vídeo/imagem com ${ctx.prefix}setgif <comando>\nVoltar ao padrão (dono): ${ctx.prefix}delgif <comando>`),true;
    }
    if(!ehDonoCtx(ctx))return reply('⛔ Só o dono pode mudar/apagar GIF.'),true;
    const alvo=alvoGif(args,ctx.prefix);
    if(!alvo)return reply(`Use: ${ctx.prefix}${cmd} <comando de GIF>`+(cmd==='setgif'?' citando um GIF, vídeo ou imagem.':'')),true;
    const db=gifsCustom();
    if(cmd==='delgif'){
      const antigo=db[alvo];delete db[alvo];store.save('gifs-custom',db);
      if(antigo?.file)try{fs.unlinkSync(path.join(GIFS_DIR,path.basename(antigo.file)))}catch{}
      return reply(`🗑️ GIF do ${ctx.prefix}${alvo} apagado. Voltou ao padrão.`),true;
    }
    const q=await quotedBuffer(ctx);
    if(!q||!['videoMessage','imageMessage','stickerMessage'].includes(q.type))return reply(`Cite um GIF, vídeo ou imagem com ${ctx.prefix}setgif ${alvo}.`),true;
    if(!q.buf?.length)return reply('⚠️ Não consegui baixar essa mídia.'),true;
    if(q.buf.length>16*1024*1024)return reply('⚠️ Mídia muito grande (máx. 16 MB).'),true;
    const extPorMime={'video/mp4':'mp4','image/gif':'gif','image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
    const ext=extPorMime[String(q.mime).split(';')[0]]||(q.type==='videoMessage'?'mp4':q.type==='stickerMessage'?'webp':'jpg');
    const tipo=(ext==='mp4'||ext==='gif')?'video':'image';
    fs.mkdirSync(GIFS_DIR,{recursive:true});
    const nome=`${alvo}.${ext}`;const destino=path.join(GIFS_DIR,nome);const tmp=destino+'.tmp';
    fs.writeFileSync(tmp,q.buf);fs.renameSync(tmp,destino);
    const antigo=db[alvo];
    if(antigo?.file&&antigo.file!==nome)try{fs.unlinkSync(path.join(GIFS_DIR,path.basename(antigo.file)))}catch{}
    db[alvo]={file:nome,type:tipo,mime:q.mime||'',updatedAt:new Date().toISOString()};
    store.save('gifs-custom',db);
    return reply(`🎬 GIF do ${ctx.prefix}${alvo} atualizado! Agora ele usa esse.`),true;
  }
  // Interações com GIF normal (sem expor LID cru)
  const interacoes=INTERACOES;
  if(interacoes[cmd]){
    const[cat,emoji,verbo]=interacoes[cmd];
    const alvo=ctx.mentioned?.[0];
    if(!alvo)return reply(`Use: ${ctx.prefix}${cmd} @pessoa`),true;
    const rotulo=async(jid)=>{
      if(String(jid).endsWith('@s.whatsapp.net'))return '@'+String(jid).split('@')[0];
      if(ctx.isGroup){try{const meta=await ctx.client.groupMetadata(ctx.from);const p=meta.participants.find(p=>p.id===jid||p.lid===jid);const fone=p?.phoneNumber||p?.jid;if(fone&&String(fone).endsWith('@s.whatsapp.net'))return '@'+String(fone).split('@')[0]}catch{}}
      return null;
    };
    const quem=await rotulo(ctx.senderAlt&&String(ctx.senderAlt).endsWith('@s.whatsapp.net')?ctx.senderAlt:ctx.sender);
    const quemAlvo=await rotulo(alvo);
    const texto=`${emoji} ${quem||ctx.pushname||'Alguém'} ${verbo} ${quemAlvo||'você'}!`;
    const mentions=[ctx.sender,alvo].filter(Boolean);
    const custom=arquivoGifCustom(cmd);
    if(custom){
      try{
        const midia=fs.readFileSync(custom.path);
        if(custom.type==='video')await ctx.client.sendMessage(ctx.from,{video:midia,gifPlayback:true,caption:texto,mentions},{quoted:ctx.info});
        else await ctx.client.sendMessage(ctx.from,{image:midia,caption:texto,mentions},{quoted:ctx.info});
        return true;
      }catch{}
    }
    let gif=null;
    try{const d=await fetchJson('https://nekos.best/api/v2/'+cat);gif=d.results?.[0]?.url||null}catch{}
    if(gif)await ctx.client.sendMessage(ctx.from,{video:{url:gif},gifPlayback:true,caption:texto,mentions},{quoted:ctx.info});
    else await ctx.client.sendMessage(ctx.from,{text:texto,mentions},{quoted:ctx.info});
    return true;
  }
  // Fallback preservando o comando do Shadow com resposta segura
  const genericos=[
    `⚡ ${cmd}${x?': '+x:''}\nResultado: ${pct()}%`,
    `⚡ ${cmd} executado${x?' para '+x:''}.`,
    `🎲 ${cmd}: ${rnd(['sim','não','talvez','com certeza','melhor esperar'])}`
  ];
  return reply(rnd(genericos)),true;
 }catch(e){await reply('⚠️ Erro no comando: '+(e?.message||e));return true}
}
module.exports={handle,comandos,baixarMidia,DL_AUDIO,DL_VIDEO,INTERACOES,COMANDOS_GIF,ehDonoCtx,alvoGif,gifsCustom,arquivoGifCustom};

const fs=require('fs');const path=require('path');const readline=require('readline');const {execFile,spawn}=require('child_process');
const {handle,comandos}=require('./lib/commands');const store=require('./lib/store');
const config=JSON.parse(fs.readFileSync(path.join(__dirname,'config.json'),'utf8'));
const prefix=config.prefix||'!';const nomeBot=config.nomeBot||'Shadow';
const SET=new Set(comandos.map(c=>c.toLowerCase()));
let socketAtual=null,iniciando=false,timer=null,tentativas=0,reiniciando=false;const LOCK=path.join(__dirname,'.shadow.pid');const flood=new Map();
function extrairTexto(info){const m=info?.message||{};return[m.conversation,m.extendedTextMessage?.text,m.imageMessage?.caption,m.videoMessage?.caption,m.documentMessage?.caption,m.buttonsResponseMessage?.selectedButtonId,m.listResponseMessage?.singleSelectReply?.selectedRowId,m.templateButtonReplyMessage?.selectedId].find(v=>typeof v==='string')||''}
function analisar(body){
 const texto=String(body||'').trim();let conteudo=null;
 if(texto.startsWith(prefix))conteudo=texto.slice(prefix.length).trim();
 else{const first=texto.split(/\s+/)[0]?.toLowerCase();if(SET.has(first))conteudo=texto;}
 if(!conteudo)return{comando:null,args:[],x:''};
 const partes=conteudo.split(/\s+/);const comando=partes.shift().toLowerCase();
 return{comando,args:partes,x:partes.join(' ')};
}

function numeroDeJid(jid){const m=String(jid||'').match(/^(\d+)(?::\d+)?@(s\.whatsapp\.net|lid)$/);return m?m[1]:''}
function salvarConfig(){const arq=path.join(__dirname,'config.json');const tmp=arq+'.tmp';fs.writeFileSync(tmp,JSON.stringify(config,null,2)+'\n');fs.renameSync(tmp,arq)}
function virarDono({cfg=config,sender,senderAlt,pushname='',mentioned=[],args=[],salvar=salvarConfig}={}){
 const remetente=numeroDeJid(senderAlt)||numeroDeJid(sender);
 if(!remetente)return'❌ Não consegui identificar seu número.';
 const atual=String(cfg.numero_dono||'').replace(/\D/g,'');
 if(!atual){
  cfg.numero_dono=remetente;if(pushname)cfg.dono=pushname;salvar();
  return`👑 Agora você é o dono do ${nomeBot}.`;
 }
 if(remetente!==atual)return'⛔ Já tem dono. Só o dono atual pode transferir.';
 const alvo=numeroDeJid(mentioned[0])||String(args[0]||'').replace(/\D/g,'');
 if(!/^\d{10,15}$/.test(alvo))return`Use: ${prefix}virardono @pessoa ou ${prefix}virardono 5511999999999`;
 cfg.numero_dono=alvo;salvar();
 return`👑 Dono transferido para ${alvo}.`;
}

function ehDono({cfg=config,sender,senderAlt}={}){const dono=String(cfg.numero_dono||'').replace(/\D/g,'');return !!dono&&(numeroDeJid(senderAlt)===dono||numeroDeJid(sender)===dono)}
function pidVivo(pid){try{process.kill(pid,0);return true}catch(e){return e.code==='EPERM'}}
function cmdline(pid){try{return fs.readFileSync(`/proc/${pid}/cmdline`,'utf8').replace(/\0/g,' ')}catch{return''}}
const dormir=(ms)=>new Promise(r=>setTimeout(r,ms));
async function esperarMorte(pid,ms,vivo,dormirFn){const fim=Date.now()+ms;while(vivo(pid)&&Date.now()<fim)await dormirFn(100);return !vivo(pid)}
async function adquirirTrava({arquivo=LOCK,pidAtual=process.pid,vivo=pidVivo,cmd=cmdline,matar=(p,sig)=>process.kill(p,sig),dormirFn=dormir}={}){
 let antigo=0;try{antigo=parseInt(fs.readFileSync(arquivo,'utf8'),10)||0}catch{}
 if(antigo&&antigo!==pidAtual&&vivo(antigo)&&/index\.js/.test(cmd(antigo))){
  try{matar(antigo,'SIGTERM')}catch{}
  if(!await esperarMorte(antigo,3000,vivo,dormirFn)){try{matar(antigo,'SIGKILL')}catch{}await esperarMorte(antigo,2000,vivo,dormirFn)}
 }
 const tmp=arquivo+'.tmp.'+pidAtual;fs.writeFileSync(tmp,String(pidAtual));fs.renameSync(tmp,arquivo);
 return antigo||null;
}
function limparTrava({arquivo=LOCK,pidAtual=process.pid}={}){try{if(parseInt(fs.readFileSync(arquivo,'utf8'),10)===pidAtual)fs.unlinkSync(arquivo)}catch{}}
function reiniciarProcesso({spawnFn=spawn,sair=()=>process.exit(0)}={}){
 if(reiniciando)return false;reiniciando=true;
 if(timer){clearTimeout(timer);timer=null}
 try{const pai=cmdline(process.ppid);if(pai.includes('start.sh')){setTimeout(sair,500);return true}}catch{}
 try{socketAtual?.end?.()}catch{}
 let fd='ignore';try{fd=fs.openSync(path.join(__dirname,'restart.log'),'a')}catch{}
 const filho=spawnFn(process.execPath,[path.join(__dirname,'index.js')],{cwd:__dirname,detached:true,stdio:['ignore',fd,fd],env:{...process.env,SHADOW_REINICIO:'1'}});
 filho.unref?.();if(typeof fd==='number'){try{fs.closeSync(fd)}catch{}}
 setTimeout(sair,500);return true;
}
function preservarArquivos(){const guardados=new Map();const guardar=(arq)=>{try{guardados.set(arq,fs.readFileSync(arq))}catch{}};guardar(path.join(__dirname,'config.json'));const db=path.join(__dirname,'database');try{for(const nome of fs.readdirSync(db))guardar(path.join(db,nome))}catch{}return()=>{for(const[arq,conteudo]of guardados){try{fs.mkdirSync(path.dirname(arq),{recursive:true});fs.writeFileSync(arq,conteudo)}catch{}}}}
async function atualizarBot({executar=execFile}={}){const restaurar=preservarArquivos();try{const saida=await new Promise((resolve,reject)=>executar('git',['pull','--ff-only','origin','main'],{cwd:__dirname,timeout:120000},(erro,stdout,stderr)=>erro?reject(new Error(String(stderr||stdout||erro.message).trim().slice(-500))):resolve(String(stdout||'').trim())));restaurar();const jaAtual=/already up.to.date|já está atualizado/i.test(saida);return{atualizou:!jaAtual,texto:jaAtual?'🖤 Já estou atualizado.':'🖤 Atualizado!'}}catch(e){restaurar();return{atualizou:false,texto:'❌ Não consegui atualizar.'}}}
function agendar(motivo){if(timer)return;tentativas++;const espera=Math.min(60000,2000*2**Math.min(tentativas-1,5));console.log(`Reconectando em ${espera/1000}s (${motivo})`);timer=setTimeout(()=>{timer=null;StartShadow().catch(e=>{console.error(e);agendar('falha')})},espera);}
async function pedirNumero(){const rl=readline.createInterface({input:process.stdin,output:process.stdout});try{return await new Promise(r=>rl.question('Digite seu número:\n',r))}finally{rl.close()}}
async function StartShadow(){
 if(iniciando||socketAtual)return socketAtual;iniciando=true;
 try{
  const{default:makeWASocket,useMultiFileAuthState,fetchLatestBaileysVersion,Browsers,DisconnectReason}=require('@whiskeysockets/baileys');
  const pino=require('pino');
  const{state,saveCreds}=await useMultiFileAuthState(path.join(__dirname,'sessao'));
  const{version}=await fetchLatestBaileysVersion();
  const client=makeWASocket({version,auth:state,logger:pino({level:'silent'}),browser:Browsers.windows('Chrome'),syncFullHistory:false,markOnlineOnConnect:false,printQRInTerminal:false});
  socketAtual=client;let pairing=false;
  client.ev.on('creds.update',async()=>{try{await saveCreds()}catch{}});
  client.ev.on('connection.update',async(update)=>{
   const{connection,lastDisconnect,qr}=update||{};
   if(qr&&!client.authState?.creds?.registered&&!client.authState?.creds?.me&&!pairing){pairing=true;try{const numero=String(await pedirNumero()).replace(/\D/g,'');let codigo=await client.requestPairingCode(numero);codigo=codigo?.match(/.{1,4}/g)?.join('-')||codigo;console.log('Código de pareamento:',codigo)}catch(e){pairing=false;console.error(e.message)}}
   if(connection==='open'){tentativas=0;console.log(`✅ ${nomeBot} conectado`)}
   if(connection==='close'){const code=lastDisconnect?.error?.output?.statusCode;if(socketAtual===client)socketAtual=null;try{client.ev.removeAllListeners?.()}catch{};if(code===DisconnectReason.loggedOut)console.log('Deslogado ('+code+'). Apague sessao para parear de novo.');else if(!reiniciando)agendar('conexão fechada')}
  });
  client.ev.on('messages.upsert',async({messages}={})=>{
   try{
    const info=messages?.[0];if(!info?.message||info.key?.fromMe)return;
    const from=info.key?.remoteJid;if(!from||from==='status@broadcast')return;
    const isGroup=from.endsWith('@g.us');const sender=isGroup?info.key?.participant:from;const senderAlt=isGroup?info.key?.participantAlt:info.key?.remoteJidAlt;
    const body=extrairTexto(info);const grupos=store.load('grupos');const g=grupos[from]||{};
    // anti-flood: 8 msgs/10s por pessoa
    const now=Date.now();const key=from+':'+sender;const arr=(flood.get(key)||[]).filter(t=>now-t<10000);arr.push(now);flood.set(key,arr);
    if(arr.length>8)return;
    if(isGroup&&g.antilinkgp&&/chat\.whatsapp\.com|https?:\/\//i.test(body)){try{await client.sendMessage(from,{delete:info.key})}catch{}return}
    if(isGroup&&(g.antipalavrao||g['antipalavrão'])&&/\b(merda|porra|caralho|fdp)\b/i.test(body)){try{await client.sendMessage(from,{delete:info.key})}catch{}return}
    const{comando,args,x}=analisar(body);if(!comando)return;
    const mentioned=info.message?.extendedTextMessage?.contextInfo?.mentionedJid||[];
    const ctx={client,info,from,sender,senderAlt,isGroup,pushname:info.pushName||'',comando,args,x,prefix,config,mentioned,startedAt:Date.now(),reply:t=>client.sendMessage(from,{text:String(t)},{quoted:info})};
    if(comando==='virardono'){await ctx.reply(virarDono(ctx));return}if(comando==='reiniciar'){if(!ehDono(ctx)){await ctx.reply('⛔ Só o dono pode reiniciar.');return}await ctx.reply('🔄 Reiniciando...');reiniciarProcesso();return}if(comando==='atualizar'){if(!ehDono(ctx)){await ctx.reply('⛔ Só o dono pode atualizar.');return}await ctx.reply('⬇️ Atualizando...');const r=await atualizarBot();await ctx.reply(r.texto+(r.atualizou?'\n🔄 Reiniciando...':''));if(r.atualizou)reiniciarProcesso();return}await handle(ctx);
   }catch(e){console.error('Erro mensagem:',e?.message||e)}
  });
  return client;
 }finally{iniciando=false}
}
if(require.main===module){process.on('exit',()=>limparTrava());process.on('SIGTERM',()=>process.exit(0));process.on('SIGINT',()=>process.exit(0));adquirirTrava().then(()=>StartShadow()).catch(e=>{console.error(e);agendar('inicialização')})}
module.exports={StartShadow,extrairTexto,analisar,virarDono,ehDono,atualizarBot,reiniciarProcesso,adquirirTrava,limparTrava,pidVivo};

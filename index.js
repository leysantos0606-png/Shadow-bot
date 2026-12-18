const fs=require('fs');const path=require('path');const readline=require('readline');
const {handle,comandos}=require('./lib/commands');const store=require('./lib/store');
const config=JSON.parse(fs.readFileSync(path.join(__dirname,'config.json'),'utf8'));
const prefix=config.prefix||'!';const nomeBot=config.nomeBot||'Shadow';
const SET=new Set(comandos.map(c=>c.toLowerCase()));
let socketAtual=null,iniciando=false,timer=null,tentativas=0;const flood=new Map();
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
   if(connection==='close'){const code=lastDisconnect?.error?.output?.statusCode;if(socketAtual===client)socketAtual=null;try{client.ev.removeAllListeners?.()}catch{};if(code===DisconnectReason.loggedOut)console.log('Deslogado ('+code+'). Apague sessao para parear de novo.');else agendar('conexão fechada')}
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
    if(comando==='virardono'){await ctx.reply(virarDono(ctx));return}await handle(ctx);
   }catch(e){console.error('Erro mensagem:',e?.message||e)}
  });
  return client;
 }finally{iniciando=false}
}
if(require.main===module)StartShadow().catch(e=>{console.error(e);agendar('inicialização')});
module.exports={StartShadow,extrairTexto,analisar,virarDono};

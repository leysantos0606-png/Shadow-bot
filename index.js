const fs=require('fs');const path=require('path');const readline=require('readline');const {execFile}=require('child_process');
const {handle,comandos}=require('./lib/commands');const store=require('./lib/store');
const config=JSON.parse(fs.readFileSync(path.join(__dirname,'config.json'),'utf8'));
const prefix=config.prefix||'!';const nomeBot=config.nomeBot||'Shadow';
const SET=new Set(comandos.map(c=>c.toLowerCase()));
let socketAtual=null,iniciando=false,timer=null,tentativas=0,reiniciando=false;const LOCK=path.join(__dirname,'.shadow.pid');const flood=new Map();const enviadas=new Map();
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

function registrarEnviada(from,key){if(!from||!key?.id)return;const arr=enviadas.get(from)||[];if(!arr.some(k=>k.id===key.id))arr.push(key);enviadas.set(from,arr.slice(-100))}
function rastrearEnvios(client){const orig=client.sendMessage.bind(client);client.sendMessage=async(jid,content,opts)=>{const r=await orig(jid,content,opts);if(!content?.delete&&r?.key)registrarEnviada(jid,r.key);return r};return client}
async function ehAdminOuDono(ctx){if(ehDono(ctx))return true;if(!ctx.isGroup)return false;try{const meta=await ctx.client.groupMetadata(ctx.from);const ids=new Set([ctx.sender,ctx.senderAlt].filter(Boolean));const nums=new Set([numeroDeJid(ctx.sender),numeroDeJid(ctx.senderAlt)].filter(Boolean));return meta.participants.some(p=>p.admin&&(ids.has(p.id)||ids.has(p.lid)||nums.has(numeroDeJid(p.id))||nums.has(numeroDeJid(p.phoneNumber||p.jid))))}catch{return false}}
async function limparChat(ctx){if(!ctx.isGroup)return ctx.reply('🖤 Só em grupo.');if(!await ehAdminOuDono(ctx))return ctx.reply('⛔ Só admin ou dono pode limpar.');const n=Math.min(50,Math.max(1,parseInt(ctx.args?.[0],10)||20));const keys=(enviadas.get(ctx.from)||[]).slice(-n);let apagadas=0;for(const key of keys.reverse()){try{await ctx.client.sendMessage(ctx.from,{delete:key});apagadas++}catch{}}enviadas.set(ctx.from,(enviadas.get(ctx.from)||[]).filter(k=>!keys.some(x=>x.id===k.id)));return ctx.client.sendMessage(ctx.from,{text:`🖤 *Shadow Garden*\n🧹 Limpeza feita${apagadas?` · ${apagadas} apagada${apagadas>1?'s':''}`:''}.`})}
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
function reiniciarProcesso({sair=(c)=>process.exit(c)}={}){
 if(reiniciando)return false;reiniciando=true;
 if(timer){clearTimeout(timer);timer=null}
 try{socketAtual?.end?.()}catch{}
 // Supervisor (start.sh, via npm start) religa ao ver saída 42. Sem spawn detached.
 setTimeout(()=>sair(42),500);return true;
}
function preservarArquivos(){const guardados=new Map();const guardar=(arq)=>{try{guardados.set(arq,fs.readFileSync(arq))}catch{}};guardar(path.join(__dirname,'config.json'));const db=path.join(__dirname,'database');try{for(const nome of fs.readdirSync(db))guardar(path.join(db,nome))}catch{}return()=>{for(const[arq,conteudo]of guardados){try{fs.mkdirSync(path.dirname(arq),{recursive:true});fs.writeFileSync(arq,conteudo)}catch{}}}}
async function atualizarBot({executar=execFile}={}){const restaurar=preservarArquivos();try{const saida=await new Promise((resolve,reject)=>executar('git',['pull','--ff-only','origin','main'],{cwd:__dirname,timeout:120000},(erro,stdout,stderr)=>erro?reject(new Error(String(stderr||stdout||erro.message).trim().slice(-500))):resolve(String(stdout||'').trim())));restaurar();const jaAtual=/already up.to.date|já está atualizado/i.test(saida);return{atualizou:!jaAtual,texto:jaAtual?'🖤 Já estou atualizado.':'🖤 Atualizado!'}}catch(e){restaurar();return{atualizou:false,texto:'❌ Não consegui atualizar.'}}}
function agendar(motivo){if(timer)return;tentativas++;const espera=Math.min(60000,2000*2**Math.min(tentativas-1,5));console.log(`Reconectando em ${espera/1000}s (${motivo})`);timer=setTimeout(()=>{timer=null;StartShadow().catch(e=>{console.error(e);agendar('falha')})},espera);}
async function pedirNumero(){const rl=readline.createInterface({input:process.stdin,output:process.stdout});try{return await new Promise((resolve,reject)=>{let respondeu=false;rl.once('close',()=>{if(!respondeu){const erro=new Error('Entrada fechada antes de digitar o número. Rode npm start num terminal interativo.');erro.code='SHADOW_STDIN_FECHOU';reject(erro)}});rl.question('Digite seu número:\n',resposta=>{respondeu=true;resolve(resposta)})})}finally{rl.close()}}
let numeroPareamento='';
async function obterNumeroPareamento(creds,pedir=pedirNumero){
 if(creds?.registered||creds?.me)return'';
 if(numeroPareamento)return numeroPareamento;
 for(let i=0;i<3;i++){const numero=String(await pedir()).replace(/\D/g,'');if(/^\d{10,15}$/.test(numero)){numeroPareamento=numero;return numero}console.log('Número inválido. Use DDI+DDD+número, só dígitos.')}
 throw new Error('Número de pareamento inválido.');
}
async function solicitarCodigoPareamento(client,numero){
 let codigo=await client.requestPairingCode(numero);
 codigo=codigo?.match(/.{1,4}/g)?.join('-')||codigo;
 console.log('Código de pareamento:',codigo);
 return codigo;
}
async function StartShadow(){
 if(iniciando||socketAtual)return socketAtual;iniciando=true;
 try{
  const{default:makeWASocket,useMultiFileAuthState,fetchLatestBaileysVersion,Browsers,DisconnectReason}=require('@whiskeysockets/baileys');
  const pino=require('pino');
  const{state,saveCreds}=await useMultiFileAuthState(path.join(__dirname,'sessao'));
  // Pede o número UMA vez, antes de abrir o socket: pedir depois do QR fazia
  // o socket fechar enquanto a pessoa digitava e cada reconnect pedia de novo.
  const numero=await obterNumeroPareamento(state.creds);
  const{version}=await fetchLatestBaileysVersion();
  const client=makeWASocket({version,auth:state,logger:pino({level:'silent'}),browser:Browsers.windows('Chrome'),syncFullHistory:false,markOnlineOnConnect:false,printQRInTerminal:false});
  socketAtual=rastrearEnvios(client);let pairing=false;
  const pedirCodigo=async()=>{if(!numero||pairing||client.authState?.creds?.registered||client.authState?.creds?.me)return;pairing=true;try{await solicitarCodigoPareamento(client,numero)}catch(e){pairing=false;console.error('Erro ao gerar código:',e.message)}};
  client.ev.on('creds.update',async()=>{try{await saveCreds()}catch{}});
  client.ev.on('connection.update',async(update)=>{
   const{connection,lastDisconnect,qr}=update||{};
   if(qr)pedirCodigo();
   if(connection==='open'){tentativas=0;console.log(`✅ ${nomeBot} conectado`)}
   if(connection==='close'){const code=lastDisconnect?.error?.output?.statusCode;if(socketAtual===client)socketAtual=null;try{client.ev.removeAllListeners?.()}catch{};if(code===DisconnectReason.loggedOut)console.log('Deslogado ('+code+'). Apague sessao para parear de novo.');else if(!reiniciando)agendar('conexão fechada')}
  });
  client.ev.on('messages.upsert',async({messages}={})=>{
   try{
    const info=messages?.[0];if(!info?.message)return;if(info.key?.fromMe){registrarEnviada(info.key.remoteJid,info.key);return}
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
    if(comando==='limpar'){await limparChat(ctx);return}if(comando==='virardono'){await ctx.reply(virarDono(ctx));return}if(comando==='reiniciar'){if(!ehDono(ctx)){await ctx.reply('⛔ Só o dono pode reiniciar.');return}await ctx.reply('🔄 Reiniciando...');reiniciarProcesso();return}if(comando==='atualizar'){if(!ehDono(ctx)){await ctx.reply('⛔ Só o dono pode atualizar.');return}await ctx.reply('⬇️ Atualizando...');const r=await atualizarBot();await ctx.reply(r.texto+(r.atualizou?'\n🔄 Reiniciando...':''));if(r.atualizou)reiniciarProcesso();return}await handle(ctx);
   }catch(e){console.error('Erro mensagem:',e?.message||e)}
  });
  return client;
 }finally{iniciando=false}
}
if(require.main===module){process.on('exit',()=>limparTrava());process.on('SIGTERM',()=>process.exit(0));process.on('SIGINT',()=>process.exit(0));adquirirTrava().then(()=>StartShadow()).catch(e=>{if(e?.code==='SHADOW_STDIN_FECHOU'){console.error(e.message);process.exit(0)}console.error(e);agendar('inicialização')})}
module.exports={limparChat,ehAdminOuDono,registrarEnviada,enviadas,StartShadow,extrairTexto,analisar,virarDono,ehDono,atualizarBot,reiniciarProcesso,adquirirTrava,limparTrava,pidVivo,obterNumeroPareamento,solicitarCodigoPareamento};

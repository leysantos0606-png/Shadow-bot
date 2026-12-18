const fs=require('fs');const path=require('path');
const DIR=path.join(__dirname,'..','database');
function load(name,fallback={}){try{return JSON.parse(fs.readFileSync(path.join(DIR,name+'.json'),'utf8'))}catch{return fallback}}
function save(name,data){fs.mkdirSync(DIR,{recursive:true});const f=path.join(DIR,name+'.json');const t=f+'.tmp';fs.writeFileSync(t,JSON.stringify(data,null,2));fs.renameSync(t,f)}
module.exports={load,save};

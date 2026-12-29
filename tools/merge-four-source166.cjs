const fs=require('fs'),F=require('../four-source166');
const stage=process.argv[2],prior=process.argv[3];
if(!stage||!prior)throw Error('missing cache paths');
const data=JSON.parse(fs.readFileSync(stage,'utf8'));
const old=fs.existsSync(prior)?JSON.parse(fs.readFileSync(prior,'utf8')):{sources:[],previous:[]};
data.fourArchive166=F.mergeAuto(F.fromCache(old),F.fromCache(data));
fs.writeFileSync(stage,JSON.stringify(data,null,2));
console.log('Four-source immutable archive:',data.fourArchive166.length,'source snapshots');

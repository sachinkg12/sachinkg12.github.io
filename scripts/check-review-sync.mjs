import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {serviceSummary,serviceCategory} from '../site/service.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const writingRoot=process.argv[2];
if(!writingRoot)throw Error('Pass the writing-site checkout path as the first argument.');
const matter=createRequire(path.resolve(writingRoot,'package.json'))('gray-matter');
const data=JSON.parse(fs.readFileSync(path.join(root,'content/portfolio.json'),'utf8'));
const entries=fs.readdirSync(path.join(writingRoot,'content/activity')).filter(name=>/\.mdx?$/.test(name)).map(name=>matter(fs.readFileSync(path.join(writingRoot,'content/activity',name),'utf8')).data);
const published=entries.filter(r=>(r.type==='reviewing'||r.service?.role)&&!r.upcoming&&(r.date instanceof Date?r.date.toISOString().slice(0,10):r.date)<=data.updated);
const bySlug=new Map(published.map(r=>[r.slug,r]));
const reviewFields=(r,kind)=>({type:'reviewing',reviewCount:r.papers,reviewStatus:r.status,reviewKind:kind});
// Contracts extend by service category rather than parsing reader-facing prose.
const contracts={
  reviewing:r=>reviewFields(r,'manuscript'),
  chairs:r=>reviewFields(r,'area-chair'),
  artifacts:r=>reviewFields(r,'artifact'),
  sessions:r=>({type:'community','service.role':r.role,'service.status':r.status,'service.scheduledDate':r.date,'service.sessionCount':r.sessions.length,'service.presentationCount':r.sessions.reduce((n,s)=>n+s.papers.length,0)}),
};
const valueAt=(record,field)=>field.split('.').reduce((value,key)=>value?.[key],record);
const errors=[];
for(const record of data.service){
  const writing=bySlug.get(record.id);
  if(!writing){errors.push(`Missing writing-site record: ${record.id}`);continue;}
  const contract=contracts[serviceCategory(record)];
  if(!contract){errors.push(`Unsupported service category: ${record.id}`);continue;}
  for(const [field,expected]of Object.entries(contract(record)))if((valueAt(writing,field)??null)!==(expected??null))errors.push(`Different ${field}: ${record.id}`);
}
for(const r of published)if(!data.service.some(s=>s.id===r.slug))errors.push(`Missing portfolio role: ${r.slug}`);
if(published.some(r=>/cpal/i.test(r.slug))||data.service.some(r=>/cpal/i.test(r.id)))errors.push('CPAL must stay unpublished and outside the portfolio.');
if(errors.length)throw Error(errors.join('\n'));
console.log(JSON.stringify({asOf:data.updated,alignedRoles:data.service.length,writingServiceRecords:published.length,writingReviewRecords:published.filter(r=>r.type==='reviewing').length,cpalExcluded:true,...serviceSummary(data.service)},null,2));

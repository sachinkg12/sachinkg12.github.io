import {serviceCategory} from './service.mjs';
import {renderServiceCards,escapeServiceText as e} from './service-cards.mjs';

/** Session presentations are public program items, never manuscript-review or authored-paper counts. */
export function renderSessionChairing(records,{compact=false,headingLevel=2}={}) {
  const sessionHeading = `h${headingLevel + 2}`;
  return renderServiceCards(records.filter(r=>serviceCategory(r)==='sessions'),{
    id:'session-chairing',title:'Session chairing',subtitle:'Technical sessions',compact,headingLevel,
    metadata:r=>[r.role,r.dateLabel,r.timezone],
    source:r=>({href:r.url,label:'Official conference program'}),
    details:(r,{compact})=>`<ul style="padding-left:22px;line-height:1.75">${r.sessions.map(s=>`<li><strong><a href="${e(r.url)}#page=${s.programPage}">${e(s.code)}: ${e(s.title)}</a></strong><br>${e(s.time)} · ${e(s.room)} · ${s.papers.length} presentations</li>`).join('')}</ul>${compact?'':`<details style="margin-block:20px"><summary style="cursor:pointer;color:#24583b">View ${r.sessions.reduce((n,s)=>n+s.papers.length,0)} presentations</summary>${r.sessions.map(s=>`<${sessionHeading} style="margin:20px 0 10px;font-size:17px">${e(s.code)}: ${e(s.title)}</${sessionHeading}><ol style="padding-left:24px;line-height:1.7">${s.papers.map(p=>`<li style="margin-bottom:10px"><span class="meta">${e(p.time)} · ${e(p.id)}</span><br>${e(p.title)}</li>`).join('')}</ol>`).join('')}</details>`}`,
  });
}

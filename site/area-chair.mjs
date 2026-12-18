import {serviceCategory,serviceWorkload} from './service.mjs';
import {renderServiceCards,escapeServiceText as e} from './service-cards.mjs';

export function renderAreaChairing(records,{compact=false,headingLevel=2}={}) {
  return renderServiceCards(records.filter(r=>serviceCategory(r)==='chairs'),{
    id:'service-chairs',title:'Area chairing',subtitle:'Review assessment and recommendations',compact,headingLevel,
    metadata:r=>[r.role,r.status,r.scope],
    details:r=>`<p class="meta" style="color:#24583b;margin-block:18px"><strong>Workload: ${e(serviceWorkload(r))}</strong></p>`,
    source:r=>({href:r.writeup||r.url,label:'Role details'}),
  });
}

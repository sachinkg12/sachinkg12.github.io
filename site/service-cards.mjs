export const escapeServiceText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=escapeServiceText;

/** One card layout, extended through role-specific metadata, details and source links. */
export function renderServiceCards(records,{id,title,subtitle,metadata,details,source,compact=false}) {
  if(!records.length)return '';
  return `<section id="${e(id)}" aria-labelledby="${e(id)}-title" class="section service-group" style="margin-block:36px"><div class="group-heading"><h2 id="${e(id)}-title" style="font-size:28px">${e(title)}</h2><p>${e(subtitle)}</p></div>${records.map(r=>{
    const link=source(r);
    return `<article class="media-mention" data-service-id="${e(r.id)}" data-service-status="${e(r.status)}" style="border:1px solid #d9e1c1;border-radius:14px;padding:26px;margin-block:18px"><p class="meta" style="color:#24583b">${metadata(r).filter(Boolean).map(e).join(' · ')}</p><h3 style="font-size:23px;margin-bottom:15px">${e(r.title)}</h3><p style="font-size:16px;line-height:1.7">${e(r.description)}</p>${details(r,{compact})}<a href="${e(link.href)}" class="text-link" style="text-decoration:underline;text-underline-offset:4px">${e(link.label)}</a></article>`;
  }).join('')}</section>`;
}

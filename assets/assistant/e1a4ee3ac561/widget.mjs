import {createLocalProvider} from './search.mjs';
import {installCharacterControls} from './character.mjs';

const icon = {
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  send:'<path d="m5 12 7-7 7 7M12 5v14"/>',
  clear:'<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  voice:'<path d="m11 5-6 4H2v6h3l6 4ZM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>',
};
const svg = name => `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon[name]}</svg>`;

/** Rendering depends only on answer(question, options), not on a retrieval model or source format. */
export class PortfolioAssistant extends HTMLElement {
  #characterControls; #provider; #config; #history = []; #abort; #question; #voice = false;
  set provider(value) { this.#provider = value; }
  get provider() { return this.#provider; }
  async connectedCallback() {
    if (this.shadowRoot) return;
    this.#abort = new AbortController();
    try {
      const response = await fetch(this.getAttribute('data-index'), {signal:this.#abort.signal, credentials:'omit'});
      if (!response.ok) throw Error('Knowledge unavailable');
      const knowledge = await response.json();
      this.#provider ||= createLocalProvider(knowledge);
      this.#config = knowledge.config;
      this.#render();
    } catch (error) {
      if (error.name !== 'AbortError') console.warn('Portfolio guide could not load. The rest of the site is available.');
    }
  }
  disconnectedCallback() {
    this.#abort?.abort(); this.#question?.abort(); this.#characterControls?.destroy();
    if (this.#voice) window.speechSynthesis?.cancel();
  }
  #render() {
    const shadow = this.attachShadow({mode:'open'});
    shadow.innerHTML = `<link rel="stylesheet" href="${new URL('./widget.css', import.meta.url)}">
      <button class="launcher" type="button" draggable="false" aria-haspopup="dialog" aria-expanded="false" aria-controls="guide">
        <span class="avatar"><img alt="" width="76" height="76" draggable="false"><span class="walk-frame" aria-hidden="true"></span></span>
        <span class="launcher-copy"><strong></strong><span>Find a paper, talk or project <span aria-hidden="true">↗</span></span></span>
      </button>
      <span id="character-help" class="sr-only">Click to open the guide. Drag to move the character. When focused, arrow keys move it; Home returns it to the left.</span>
      <dialog id="guide" aria-labelledby="guide-title" aria-describedby="guide-subtitle">
        <header><span class="header-avatar"><img alt="Cartoon portrait of Sachin Gupta" width="58" height="58"></span>
          <div class="heading"><h2 id="guide-title"></h2><p id="guide-subtitle"></p></div>
          <button class="icon-button voice" type="button" aria-label="Read answers aloud" aria-pressed="false" title="Read answers aloud (device voice)">${svg('voice')}</button>
          <button class="icon-button close" type="button" aria-label="Close portfolio guide">${svg('close')}</button>
        </header>
        <div class="toolbar"><span class="badge"><span aria-hidden="true">●</span> PORTFOLIO GUIDE</span><button class="clear" type="button">${svg('clear')} Start over</button></div>
        <div class="conversation" role="log" aria-label="Portfolio conversation" aria-live="polite" aria-relevant="additions"></div>
        <form><label class="sr-only" for="question">Your question about Sachin</label><div class="input-row"><input id="question" placeholder="Ask about Sachin’s work…" autocomplete="off" maxlength="400" required><button class="send" type="submit" aria-label="Send question">${svg('send')}</button></div><p class="status" role="status" aria-live="polite"></p><p class="disclosure"></p></form>
      </dialog>`;
    const c = this.#config;
    // Appearance is independent of the answer provider and portfolio content adapters.
    this.dataset.position = c.appearance?.position === 'left' ? 'left' : 'right';
    this.dataset.launcher = c.appearance?.launcher === 'character' ? 'character' : 'labelled';
    this.dataset.motion = ['gentle','walking'].includes(c.appearance?.motion) ? c.appearance.motion : 'none';
    for (const img of shadow.querySelectorAll('img')) img.src = /^\/assets\/[a-z0-9.-]+$/.test(c.avatar) ? c.avatar : '/assets/sachin-gupta.webp';
    shadow.querySelector('.launcher strong').textContent = c.name;
    shadow.querySelector('.launcher').setAttribute('aria-label', c.launcherLabel || c.name);
    if (this.dataset.launcher === 'character') {
      shadow.querySelector('.launcher').title = 'Click to chat';
      if (/^\/assets\/[a-z0-9.-]+$/.test(c.appearance.character)) shadow.querySelector('.launcher img').src = c.appearance.character;
    }
    if (this.dataset.launcher === 'character' && (c.appearance.draggable || this.dataset.motion === 'walking')) {
      const launcher=shadow.querySelector('.launcher');
      if(c.appearance.draggable)launcher.setAttribute('aria-describedby','character-help');
      if (/^\/assets\/[a-z0-9.-]+$/.test(c.appearance.walkSheet || '')) shadow.querySelector('.walk-frame').style.backgroundImage = `url("${c.appearance.walkSheet}")`;
      this.#characterControls=installCharacterControls(launcher,{walking:this.dataset.motion==='walking',draggable:c.appearance.draggable===true,signal:this.#abort.signal});
    }
    shadow.querySelector('#guide-title').textContent = c.name;
    shadow.querySelector('#guide-subtitle').textContent = c.subtitle;
    shadow.querySelector('.disclosure').textContent = c.disclosure;
    const on = (selector, event, handler) => shadow.querySelector(selector).addEventListener(event, handler, {signal:this.#abort.signal});
    on('.launcher', 'click', event => {
      if(this.#characterControls?.consumeClick()){event.preventDefault();return;}
      this.#characterControls?.setOpen(true);
      shadow.querySelector('dialog').showModal();
      shadow.querySelector('.launcher').setAttribute('aria-expanded','true');
      shadow.querySelector('input').focus();
    });
    on('.close', 'click', () => shadow.querySelector('dialog').close());
    on('dialog', 'close', () => {
      this.#question?.abort();
      if (this.#voice) window.speechSynthesis?.cancel();
      this.#busy(false);
      shadow.querySelector('.launcher').setAttribute('aria-expanded','false');
      this.#characterControls?.setOpen(false);
      shadow.querySelector('.launcher').focus();
    });
    on('dialog','click', e => {
      const box=e.currentTarget.getBoundingClientRect();
      if(e.target===e.currentTarget&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)) e.currentTarget.close();
    });
    on('form', 'submit', e => {
      e.preventDefault();
      const input = shadow.querySelector('input');
      const question = input.value.trim();
      if (question) { input.value = ''; this.#ask(question); }
    });
    on('.clear','click', () => { this.#question?.abort(); this.#history = []; this.#busy(false); if (this.#voice) window.speechSynthesis?.cancel(); this.#welcome(); shadow.querySelector('input').focus(); });
    const speechAvailable = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
    shadow.querySelector('.voice').hidden = !speechAvailable;
    on('.voice','click', () => {
      this.#voice = !this.#voice;
      shadow.querySelector('.voice').setAttribute('aria-pressed',String(this.#voice));
      if (!this.#voice) window.speechSynthesis.cancel();
    });
    this.#welcome();
  }
  #welcome() {
    const log=this.shadowRoot.querySelector('.conversation'); log.replaceChildren();
    this.#message(this.#config.greeting, 'assistant');
    const suggestions=document.createElement('div');suggestions.className='suggestions';
    for (const question of this.#config.suggestions) {
      const button=document.createElement('button');button.type='button';button.textContent=question;
      button.addEventListener('click', () => this.#ask(question), {signal:this.#abort.signal});suggestions.append(button);
    }
    log.append(suggestions);
  }
  #busy(value) {
    const shadow=this.shadowRoot; if (!shadow) return;
    shadow.querySelector('form').setAttribute('aria-busy',String(value));
    shadow.querySelectorAll('input,.send,.suggestions button').forEach(e=>{e.disabled=value;});
    shadow.querySelector('.status').textContent=value?'Finding sources…':'';
  }
  #message(text, role, sources=[]) {
    const log=this.shadowRoot.querySelector('.conversation');
    const group=document.createElement('div');group.className=`message ${role}`;
    const name=document.createElement('span');name.className='speaker';name.textContent=role==='user'?'YOU':'PORTFOLIO GUIDE';
    const body=document.createElement('p');body.textContent=text;group.append(name,body);
    if(sources.length) {
      const list=document.createElement('ul');list.className='sources';list.setAttribute('aria-label','Sources for this answer');
      for(const source of sources) {
        // No response HTML is interpreted, and links are restricted before rendering.
        if(!safeSource(source.href)) continue;
        const li=document.createElement('li'),a=document.createElement('a');a.href=source.href;a.textContent=source.title+' ↗';
        if(a.origin!==location.origin){a.target='_blank';a.rel='noopener noreferrer';}
        li.append(a);list.append(li);
      }
      group.append(list);
    }
    log.append(group); group.scrollIntoView({block:'nearest'});
  }
  async #ask(question) {
    if (this.shadowRoot.querySelector('form').getAttribute('aria-busy')==='true') return;
    this.#question?.abort(); const controller=this.#question=new AbortController();
    this.#message(question,'user');this.#busy(true);
    try {
      const answer=await this.#provider.answer(question,{signal:controller.signal,history:[...this.#history]});
      controller.signal.throwIfAborted();
      this.#message(answer.text,'assistant',answer.sources);
      this.#history=[...this.#history,{question,answer}].slice(-8);
      if(this.#voice) {window.speechSynthesis.cancel();const speech=new SpeechSynthesisUtterance(answer.text);speech.lang='en-US';window.speechSynthesis.speak(speech);}
    } catch(error) {
      if(error.name!=='AbortError') this.#message('The guide is temporarily unavailable. You can still explore Research, Projects, Speaking, and About using the site navigation. Please try again.','assistant');
    } finally {
      if(this.#question===controller) {this.#busy(false);if(this.shadowRoot.querySelector('dialog').open)this.shadowRoot.querySelector('input').focus();}
    }
  }
}
function safeSource(href) {
  if(typeof href!=='string'||/[\\\u0000-\u001f]/.test(href))return false;
  if(/^\/(?!\/)/.test(href))return true;
  try{return new URL(href).protocol==='https:';}catch{return false;}
}
if(!customElements.get('portfolio-assistant'))customElements.define('portfolio-assistant',PortfolioAssistant);

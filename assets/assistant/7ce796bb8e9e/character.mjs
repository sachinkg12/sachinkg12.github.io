/** Motion and dragging are independent of chat rendering, retrieval and portfolio records. */
export function clampCharacter(point, viewport, size, padding = 8) {
  const maxX = Math.max(padding, viewport.width - size.width - padding);
  const maxY = Math.max(padding, viewport.height - size.height - padding);
  return {x: Math.min(maxX, Math.max(padding, point.x)), y: Math.min(maxY, Math.max(padding, point.y))};
}

export function walkPosition(elapsed, distance, duration = 4000, pause = 2000) {
  const half = duration + pause;
  const phase = Math.max(0, elapsed) % (half * 2);
  const returning = phase >= half;
  const within = phase % half;
  const progress = Math.min(1, within / duration);
  return {offset: distance * (returning ? 1 - progress : progress), direction: returning ? -1 : 1, walking: within < duration && distance > 0};
}

export function installCharacterControls(element, {walking = false, draggable = false, signal} = {}) {
  const listeners = new AbortController();
  const on = (target, event, fn) => target.addEventListener(event, fn, {signal:listeners.signal});
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const viewport = () => ({width: document.documentElement.clientWidth, height: window.innerHeight});
  const size = () => ({width:element.offsetWidth,height:element.offsetHeight});
  let initial, point, elapsed = 0, lastTime, frame;
  let held, moved = false, suppressClick = false, custom = false, hover = false, focus = false, open = false;
  let ready = false, initialFrame;
  function paint(next) {
    point = clampCharacter(next, viewport(), size());
    element.style.left = `${point.x}px`; element.style.top = `${point.y}px`;
    element.style.right = 'auto'; element.style.bottom = 'auto';
  }
  function standing() { element.dataset.walking = 'false'; }
  function pause() { cancelAnimationFrame(frame); frame=undefined;lastTime=undefined;standing(); }
  const canWalk = () => walking && ready && !reducedMotion.matches && !custom && !held && !hover && !focus && !open && !document.hidden;
  function start() { if (canWalk() && frame === undefined) frame=requestAnimationFrame(tick); }
  function tick(time) {
    frame=undefined;
    if (!canWalk()) {pause();return;}
    if(lastTime!==undefined)elapsed+=Math.min(50,time-lastTime);
    lastTime=time;
    // Autonomous walking remains in a small area on the left. Manual placement may use the whole viewport.
    const distance=Math.min(96,Math.max(0,viewport().width*.45-initial.x-size().width));
    const pose=walkPosition(elapsed,distance);
    paint({x:initial.x+pose.offset,y:initial.y});
    element.dataset.walking=String(pose.walking);
    element.style.setProperty('--walk-direction',String(pose.direction));
    start();
  }
  function reset() {
    custom=false;elapsed=0;
    const margin=viewport().width<=600?12:24;
    initial=clampCharacter({x:margin,y:viewport().height-size().height-(viewport().width<=600?16:22)},viewport(),size());
    paint(initial);start();
  }
  // Wait for the shadow stylesheet, otherwise a just-created launcher has no reliable dimensions.
  function initialize() {
    if(listeners.signal.aborted)return;
    const stylesheet=element.getRootNode().querySelector('link[rel=stylesheet]');
    if(stylesheet && !stylesheet.sheet)return;
    if(!element.offsetWidth || !element.offsetHeight){initialFrame=requestAnimationFrame(initialize);return;}
    ready=true;reset();
  }
  initialFrame=requestAnimationFrame(initialize);
  const stylesheet=element.getRootNode().querySelector('link[rel=stylesheet]');
  if(stylesheet)on(stylesheet,'load',()=>{if(!ready)initialize();});
  on(element,'pointerenter',()=>{hover=true;pause();});
  on(element,'pointerleave',()=>{hover=false;start();});
  on(element,'focus',()=>{focus=true;pause();});
  on(element,'blur',()=>{focus=false;start();});
  on(document,'visibilitychange',()=>{if(document.hidden)pause();else start();});
  on(reducedMotion,'change',()=>{pause();start();});
  on(window,'resize',()=>{
    if(!ready)return;
    if(custom)paint(point);else{pause();reset();}
  });
  if(draggable) {
    element.dataset.draggable='true';
    element.title='Click to chat · drag to move';
    on(element,'dragstart',e=>e.preventDefault());
    const begin=(e,kind)=>{
      if(!ready)return;
      suppressClick=false;moved=false;pause();
      held={kind,id:e.pointerId,x:e.clientX,y:e.clientY,start:{...point}};
    };
    const move=e=>{
      if(!held)return;
      const dx=e.clientX-held.x,dy=e.clientY-held.y;
      if(!moved && Math.hypot(dx,dy)<6)return;
      moved=true;custom=true;element.dataset.dragging='true';
      paint({x:held.start.x+dx,y:held.start.y+dy});e.preventDefault();
    };
    const release=e=>{
      if(!held)return;
      if(moved && (e.type==='mouseup'||e.type==='pointerup'))paint({x:held.start.x+e.clientX-held.x,y:held.start.y+e.clientY-held.y});
      const pointer=held.kind==='pointer',id=held.id;
      suppressClick=moved;held=undefined;delete element.dataset.dragging;
      if(pointer&&element.hasPointerCapture(id))element.releasePointerCapture(id);
      start();
    };
    // Mouse events on the window keep dragging reliable when WebKit cancels pointer capture.
    on(element,'mousedown',e=>{if(e.button!==0)return;e.preventDefault();begin(e,'mouse');});
    on(window,'mousemove',e=>{if(held?.kind==='mouse')move(e);});
    on(window,'mouseup',e=>{if(held?.kind==='mouse')release(e);});
    on(element,'pointerdown',e=>{
      if(e.pointerType==='mouse'||!e.isPrimary)return;
      e.preventDefault();begin(e,'pointer');element.setPointerCapture(e.pointerId);
    });
    on(element,'pointermove',e=>{if(held?.kind==='pointer'&&held.id===e.pointerId)move(e);});
    for(const type of ['pointerup','pointercancel','lostpointercapture'])on(element,type,e=>{if(held?.kind==='pointer'&&held.id===e.pointerId)release(e);});
    on(window,'blur',e=>{if(held)release(e);});
    on(element,'keydown',e=>{
      if(!ready)return;
      if(e.key==='Enter'||e.key===' '){suppressClick=false;return;}
      if(e.key==='Home'){e.preventDefault();pause();reset();return;}
      const vectors={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      const vector=vectors[e.key];if(!vector)return;
      e.preventDefault();pause();custom=true;const step=e.shiftKey?40:12;
      paint({x:point.x+vector[0]*step,y:point.y+vector[1]*step});
    });
  }
  const destroy=()=>{cancelAnimationFrame(initialFrame);pause();listeners.abort();};
  signal?.addEventListener('abort',destroy,{once:true});
  return {
    consumeClick(){const skip=suppressClick;suppressClick=false;return skip;},
    setOpen(value){open=value;if(value)pause();else start();},
    destroy,
  };
}

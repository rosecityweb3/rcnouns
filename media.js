'use strict';
(() => {
  const music = one('#theme'), toggle = one('#musicToggle'), movie = one('#trailer');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const orbit = one('.orbit'), roll = one('#roll');
  const tracks = all('.storyvideo');
  let wanted = false, choice = false, transitioning = false, fadeId = 0;
  const icon = (el,name) => one('use',el)?.setAttribute('href','#'+name);
  let trailerAudible = null;
  const songs=all('#musicPanel [data-song]'), panel=one('#musicPanel');
  const chooser=one('#trackList'), status=one('#trackStatus'), root=one('.rcMusic');
  const pref='rcnouns.music.track';
  let current=songs[0];
  try { current=songs.find(b=>b.dataset.song===localStorage.getItem(pref)) || current } catch {}
  if(music.getAttribute('src')!==current.dataset.song)music.src=current.dataset.song;
  function syncTracks(){
    const playing=!music.paused;
    for(const [i,b] of songs.entries()){
      b.setAttribute('aria-pressed',String(b===current));
      one('.trackDot',b).textContent=b===current&&playing?'▶':'0'+(i+1);
    }
    chooser.title='Choose music · '+current.dataset.title;
    chooser.setAttribute('aria-label','Choose music, current track '+current.dataset.title);
    status.textContent=music.error?'Couldn’t load this track. Try again or choose another.':
      trailerAudible!==null?'Select a song to leave the trailer and play it.':
      playing?'Now playing · '+current.dataset.title:'Select a track to play it.';
  }
  function expand(value,restore=false){
    chooser.setAttribute('aria-expanded',String(value));
    panel.hidden=!value;
    if(value)current.focus({preventScroll:true});
    else if(restore)chooser.focus({preventScroll:true});
  }
  chooser.addEventListener('click',()=>expand(panel.hidden));
  one('#hideTracks').addEventListener('click',()=>expand(false,true));
  document.addEventListener('click',e=>{if(!panel.hidden&&!root.contains(e.target))expand(false)});
  document.addEventListener('focusin',e=>{if(!panel.hidden&&!root.contains(e.target))expand(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!panel.hidden){
      e.preventDefault();e.stopImmediatePropagation();expand(false,true);
    }
  },true);
  for (const song of songs) song.addEventListener('click',()=>{
    choice=true;
    wanted=false;
    if(transitioning||trailerAudible!==null)one('#skipIntro')?.click();
    tracks.forEach(v=>v.pause());
    if(song!==current||music.error){
      hold();
      current=song;
      music.src=song.dataset.song;
      music.load();
      try{localStorage.setItem(pref,song.dataset.song)}catch{}
    }
    wanted=true;
    musicState();
    expand(false);
    toggle.focus({preventScroll:true});
    start();
  });
  function musicState() {
    syncTracks();
    if (trailerAudible !== null) {
      const label = trailerAudible ? 'Mute trailer' : 'Turn on trailer sound';
      toggle.title = label;
      toggle.setAttribute('aria-label',label);
      toggle.setAttribute('aria-pressed',String(trailerAudible));
      toggle.classList.toggle('playing',trailerAudible);
      toggle.classList.remove('waiting');
      one('.soundText',toggle).textContent = trailerAudible ? 'Mute trailer' : 'Sound on';
      return;
    }
    const playing = !music.paused;
    const label = (playing ? 'Pause' : 'Play')+ ' '+current.dataset.title;
    toggle.title = label;
    toggle.setAttribute('aria-label',label);
    toggle.setAttribute('aria-pressed',String(playing));
    toggle.classList.toggle('playing',playing);
    toggle.classList.toggle('waiting',!playing && wanted && !transitioning && !busy());
    one('.soundText',toggle).textContent = current.dataset.short;
  }
  function busy() {
    return (movie && !movie.paused && !movie.ended) || tracks.some(v=>!v.paused && !v.ended && !v.muted);
  }
  function hold() {
    cancelAnimationFrame(fadeId);
    music.pause();
    musicState();
  }
  async function start() {
    if (!wanted || document.hidden || busy() || transitioning || !music.paused) return;
    try {
      try { music.volume=.01; } catch {}
      await music.play();
      const zero = performance.now();
      function rise(now) {
        if (music.paused) return;
        const pct = Math.min(1,Math.max(0,(now-zero)/1600));
        try { music.volume=.01 + .36 * pct*pct*(3-2*pct); } catch {}
        if (pct<1) fadeId=requestAnimationFrame(rise);
      }
      cancelAnimationFrame(fadeId);
      fadeId=requestAnimationFrame(rise);
    } catch { /* If playback needs a gesture, the header remains a real play button. */ }
    musicState();
  }
  ['playing','pause','error','loadedmetadata'].forEach(evt=>music.addEventListener(evt,musicState));
  window.rcTheme={
    beforeIntro() {transitioning=true;hold()},
    trailerSound(enabled) {trailerAudible = enabled;musicState()},
    afterIntro(allow) {
      trailerAudible = null;
      transitioning=false;
      if(!choice) wanted=allow;
      musicState();
      start();
    }
  };
  toggle.addEventListener('click',()=>{
    expand(false);
    if (trailerAudible !== null) {one('#sound').click();return}
    choice=true;
    wanted=music.paused;
    if(!wanted){hold();return}
    if (transitioning) one('#skipIntro')?.click();
    tracks.forEach(t=>t.pause());
    start();
  });
  musicState();
  tracks.forEach(v=>{
    const btn=one('[data-play="'+v.id+'"]');
    const title=one('span',btn).textContent;
    const audioButton=one('[data-sound="'+v.id+'"]');
    if (audioButton) {
      const audioLabel=()=>{
        const silent=v.muted || !v.volume;
        one('span',audioButton).textContent=silent ? 'Turn sound on' : 'Mute trailer';
        icon(audioButton,silent?'muted':'speaker');
      };
      audioButton.addEventListener('click',()=>{
        v.muted=!(v.muted || !v.volume);
        if (!v.muted && !v.volume) {try {v.volume=.5} catch {}}
        if (!v.muted && v.paused) btn.click();
        audioLabel();
      });
      v.addEventListener('volumechange',audioLabel);
      audioLabel();
    }
    const update=()=>{
      one('span',btn).textContent = v.ended ? 'Play again' : v.paused ? (v.currentTime ? 'Resume' : title) : 'Pause';
      icon(btn, v.ended?'replay':v.paused?'play':'pause');
    };
    btn.addEventListener('click',()=>{
      if(!v.paused){v.pause();return}
      if (v.ended) v.currentTime=0;
      v.play().catch(()=>{v.controls=true;v.focus()});
    });
    v.addEventListener('volumechange',()=>{if(!v.paused){if(v.muted)start();else hold()}});
    v.addEventListener('play',()=>{
      if(!v.muted)hold();
      if (transitioning) one('#skipIntro')?.click();
      tracks.filter(o=>o!==v).forEach(o=>o.pause());
      update();
    });
    for (const ev of ['pause','ended','error']) v.addEventListener(ev,()=>{
      update();if(!document.hidden) start()
    });
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){hold();orbit.pause();tracks.forEach(t=>t.pause())}
    else {if(!reduce.matches) orbit.play().catch(()=>{}); start()}
  });
  window.addEventListener('pagehide',hold);
  window.addEventListener('pageshow',e=>{if(e.persisted) start()});
  function scrollBand(stopped) {
    if(!roll)return;
    const label=(stopped?'Play':'Pause')+' ribbon';
    const caption=one('span',roll);
    if(caption)caption.textContent=label;
    roll.closest('.parade').classList.toggle('stopped',stopped);
    roll.setAttribute('aria-label',label);
    roll.title=label;
    icon(roll,stopped?'play':'pause');
  }
  function motion() {
    scrollBand(reduce.matches);
    if(reduce.matches) orbit.pause();
    else orbit.play().catch(()=>{});
  }
  roll?.addEventListener('click',()=>scrollBand(!roll.closest('.parade').classList.contains('stopped')));
  reduce.addEventListener('change',motion);
  motion();
  one('#viewPortrait')?.addEventListener('click',()=>one('.heroTile').click());
  if(location.hash==='#gallery') location.replace('gallery.html');
})();

'use strict';
(() => {
  const hero = one('.hero'), wall = one('.wall'), portraits = all('.wall img');
  const picker = one('.picker'), caption = one('#expandHero'), cycle = one('#cycle');
  const film = one('#cinema'), movie = one('#trailer'), watch = one('#playMovie');
  const controls = one('.film-controls'), sound = one('#sound'), wide = one('#wide');
  const note = one('#mediaNote'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 6800;
  let slide = 0, timer, rotating = !reduced.matches, visible = true;
  let active = false, launched = false, request = 0, quiet = false, level = .5;
  const icon = (button, glyph) => one('use',button).setAttribute('href','#'+glyph);
  const buttonText = (button, label, glyph) => {
    one('span',button).textContent = label;
    icon(button, glyph);
  };

  // Fade a single new plane over the last fully opaque one, without a dark frame.
  function select(n) {
    const next = (n + portraits.length) % portraits.length;
    const item = portraits[next];
    if (item.complete && !item.naturalWidth) { schedule(); return; }
    portraits.forEach((image,i) => {
      image.classList.toggle('under', i === slide && slide !== next);
      image.classList.toggle('current', i === next);
      image.setAttribute('aria-hidden',String(i !== next));
    });
    slide = next;
    one('span',caption).textContent = item.dataset.label;
    caption.setAttribute('aria-label','Enlarge '+item.dataset.label);
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (rotating && !document.hidden && visible && !active && !one('dialog[open]')) {
      timer = setTimeout(() => select(slide + 1), interval);
    }
  }
  function cycleState(value) {
    rotating = value;
    const label = (value ? 'Pause' : 'Start')+' artwork rotation';
    cycle.setAttribute('aria-label',label);
    cycle.title = label;
    icon(cycle,value ? 'pause' : 'play');
    schedule();
  }
  one('#previous').addEventListener('click',() => select(slide-1));
  one('#next').addEventListener('click',() => select(slide+1));
  cycle.addEventListener('click',() => cycleState(!rotating));
  caption.addEventListener('click',() => {
    const artwork = portraits[slide];
    display(artwork.src, artwork.dataset.label, artwork.alt);
    schedule();
  });
  all('dialog').forEach(dialog=>dialog.addEventListener('close',schedule));

  function watchLabel() {
    if (!active) {
      buttonText(watch,launched ? 'Replay trailer' : 'Play trailer',launched ? 'replay' : 'play');
    } else if (movie.paused) {
      buttonText(watch,'Resume trailer','play');
    } else {
      buttonText(watch,'Pause trailer','pause');
    }
  }
  function soundLabel() {
    const silent = movie.muted || movie.volume === 0;
    buttonText(sound,silent ? 'Tap for sound' : 'Mute',silent ? 'muted' : 'speaker');
    sound.classList.toggle('silent',silent);
    sound.setAttribute('aria-label',silent ? 'Turn on trailer sound' : 'Mute trailer');
    if (active) window.rcTheme.trailerSound(!silent);
  }
  function setVolume(value) {
    try { movie.volume = value; } catch { /* Some phones use the device volume. */ }
  }
  function setScene(playing) {
    const restore = (playing ? picker : controls).contains(document.activeElement);
    active = playing;
    hero.classList.toggle('show-film',playing);
    wall.setAttribute('aria-hidden',String(playing));
    film.setAttribute('aria-hidden',String(!playing));
    controls.hidden = !playing;
    picker.hidden = playing;
    if (restore) watch.focus({preventScroll:true});
    watchLabel();
    soundLabel();
    schedule();
  }
  const full = () => document.fullscreenElement === movie || movie.webkitDisplayingFullscreen;
  function finish(ended=false) {
    const allow = ended===true && launched && !quiet && !movie.muted;
    ++request;
    movie.pause();
    if (document.fullscreenElement === movie) document.exitFullscreen().catch(()=>{});
    else if (movie.webkitDisplayingFullscreen) movie.webkitExitFullscreen?.();
    setScene(false);
    window.rcTheme.afterIntro(allow);
  }
  async function playIntro(auto) {
    const run = ++request;
    clearTimeout(timer);
    window.rcTheme.beforeIntro();
    note.textContent = '';
    if (movie.error) movie.load();
    if (!active) {
      if (movie.readyState && movie.currentTime) movie.currentTime = 0;
      setVolume(level);
      movie.muted = quiet;
    }
    const isCurrent = () => run === request;
    try {
      try {
        await movie.play();
      } catch (err) {
        // Audible autoplay is a browser choice. Never unmute on unrelated clicks.
        if (!auto || !isCurrent() || err.name !== 'NotAllowedError') throw err;
        movie.muted = true;
        await movie.play();
      }
      if (!isCurrent()) return;
      // A manual replay may have just scrolled back into view, before the observer ran.
      const bounds=hero.getBoundingClientRect();
      visible=bounds.bottom>0 && bounds.top<innerHeight;
      if (document.hidden || !visible || one('dialog[open]')) { finish(); return; }
      launched = true;
      setScene(true);
    } catch (e) {
      if (!isCurrent()) return;
      finish();
      if (!auto) {
        note.textContent = 'The trailer could not play here. Try again or open the film directly. ';
        const link = document.createElement('a');
        link.href = movie.getAttribute('src'); link.textContent = 'Open film';
        note.append(link);
      }
    }
  }

  watch.addEventListener('click',()=>{
    if (active && !movie.paused) movie.pause();
    else {
      if(!active && window.scrollY>8){
        window.scrollTo({top:0, behavior:reduced.matches?'instant':'smooth'});
      }
      if (!active) quiet = false;
      playIntro(false);
    }
  });
  sound.addEventListener('click',()=>{
    quiet = !(movie.muted || movie.volume === 0);
    if (!quiet && !movie.volume) setVolume(level);
    movie.muted = quiet;
    if (!quiet && movie.paused) playIntro(false);
    soundLabel();
  });
  movie.addEventListener('volumechange',()=>{
    if (full()) {
      quiet = movie.muted || movie.volume === 0;
      if (movie.volume > 0) level = movie.volume;
    }
    soundLabel();
  });
  movie.addEventListener('pause',watchLabel);
  movie.addEventListener('playing',watchLabel);
  movie.addEventListener('ended',()=>finish(true));
  movie.addEventListener('error',()=>{if(active) finish()});
  one('#skipIntro').addEventListener('click',()=>finish(true));
  document.addEventListener('keydown',e=>{
    if(e.key === 'Escape' && active && !full() && !one('dialog[open]')) finish();
  });
  const canExpand = Boolean((document.fullscreenEnabled && movie.requestFullscreen) || movie.webkitEnterFullscreen);
  wide.hidden = !canExpand;
  wide.addEventListener('click', async ()=>{
    movie.controls = true;
    try {
      if (document.fullscreenEnabled && movie.requestFullscreen) await movie.requestFullscreen();
      else movie.webkitEnterFullscreen();
    } catch { movie.controls = false; }
  });
  document.addEventListener('fullscreenchange',()=>{movie.controls = !!full();});
  movie.addEventListener('webkitendfullscreen',()=>{movie.controls = false;});
  function leave() {
    if (full()) return;
    if (active) finish();
    else { ++request; movie.pause(); window.rcTheme.afterIntro(launched && !quiet && !movie.muted); schedule(); }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      visible = entry.isIntersecting;
      if (!visible && active) finish(true);
      else if (!visible) schedule();
      else schedule();
    }).observe(hero);
  }
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) {
      if (active) movie.pause();
      else if(!launched) leave();
    }
    schedule();
  });
  reduced.addEventListener('change',()=>{
    if (reduced.matches) leave();
    cycleState(!reduced.matches);
  });
  hero.addEventListener('click',e=>{
    if (active && e.target.closest('a[href^="#"]')) finish(true);
  });
  one('header').addEventListener('click',e=>{
    if (active && e.target.closest('a[href^="#"]:not([href="#top"])')) finish(true);
  });
  cycleState(!reduced.matches);
  function openAtHome(){
    if(document.hidden)return;
    document.removeEventListener('visibilitychange',openAtHome);
    if(!launched && !reduced.matches && (!location.hash || location.hash==='#top') && scrollY < 80) playIntro(true);
  }
  if(document.hidden)document.addEventListener('visibilitychange',openAtHome);
  else openAtHome();
})();

'use strict';
(() => {
  const zone = 'America/Los_Angeles';
  const dayFormat = new Intl.DateTimeFormat('sv-SE',{timeZone:zone});
  const short = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:zone});
  const clock = new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:zone});
  const find = document.getElementById('findOpportunity');
  const count = document.getElementById('opCount');
  const checked = document.getElementById('opCheck');
  const list = document.getElementById('listings');
  const filters = Array.from(document.querySelectorAll('.opFilters button'));
  const sketches = [
    'Give a Portland street sign a pair of Noggles.',
    'Turn the Steel Bridge into a giant pair of glasses.',
    'Design a gig poster with just a rose and two colors.',
    'Sketch Sauvi waiting for the last MAX train.',
    'Draw your block reflected in a pair of Noggles.',
    'Make a tiny comic about a lost food cart.',
    'Draw a rainy night using only the reflections.',
    'Invent a record sleeve for a Portland rainstorm.',
    'Give Mount Hood a new silhouette made of roses.',
    'Sketch a skate spot from the view of a wheel.',
    'Draw a rose garden growing in zero gravity.',
    'Make a sticker for your favorite neighborhood.',
    'Draw a tiny gallery inside a streetcar.',
    'Turn a bike lane into a river of stars.',
    'Imagine a mural that lights up in the rain.',
    'Draw Sauvi finding a rose on another planet.'
  ];
  const recurring = [
    {kind:'prompt',source:'Drawing Dice',title:'Draw today’s shared prompt',note:'Try the bonus constraint or set a timer for a quick study.',url:'https://drawingdice.com/daily',repeat:'Daily'},
    {kind:'prompt',source:'Inktober52',title:'Make an ink drawing each week',note:'Pick up the current prompt and add a page to your sketchbook.',url:'https://inktober.com/inktober52',repeat:'Weekly'},
    {kind:'prompt',source:'Doodlewash',title:'Follow a watercolor calendar',note:'Choose a day’s subject and paint or sketch along.',url:'https://doodlewash.com/watercolor-art-challenges/',repeat:'Monthly list'}
  ];
  const notes = {
    'https://poidh.xyz/base/bounty/1587':'Make an original meme about proving it happened. Check the combined November and December prize terms.',
    'https://poidh.xyz/base/bounty/1609':'Draw your online life as a fantasy map. Which group chat gets a tavern?',
    'https://poidh.xyz/base/bounty/1635':'Photograph something you never fixed and tell its story in a few lines.',
    'https://poidh.xyz/base/bounty/1629':'Pair an original photo with a short description of a scent.',
    'https://poidh.xyz/base/bounty/1625':'Photograph the view you kept coming back to this year.',
    'https://poidh.xyz/base/bounty/1621':'Create a holiday gift box design and review the required deliverables.'
  };
  const destinations = {
    'RACC': /^https:\/\/racc\.org\/resources\/listings\/[a-z0-9_-]+\/$/i,
    'POIDH': /^https:\/\/poidh\.xyz\/(?:mainnet|base|arbitrum|degen)\/bounty\/\d+$/,
    'Gnars DAO': /^https:\/\/www\.gnars\.com\/community\/bounties\/sopa\/\d+$/
  };
  let filter='all', data={}, loaded=false;
  function node(tag,css,text) {
    const n=document.createElement(tag);
    if (css) n.className=css;
    if (text) n.textContent=text;
    return n;
  }
  function item(r) {
    const row=node('a','opRow '+r.kind);
    row.href=r.url;
    row.target='_blank';
    row.rel='noopener noreferrer';
    const src=node('div','opSource');
    src.append(node('span','',{prompt:'Challenge',bounty:'Bounty',call:'Call for art'}[r.kind]),r.source);
    if(r.via) src.append(node('small','',r.via));
    const detail=node('div');
    detail.append(node('h3','',r.title));
    const summary=r.note||notes[r.url];
    detail.append(node('p','',[r.medium,summary].filter(Boolean).join(' · ')));
    const terms=node('div','opTerms',r.repeat||r.reward);
    if (r.date) {
      const due='Due '+short.format(new Date(r.date+'T12:00:00Z'));
      if(r.reward) terms.append(node('small','',due));
      else terms.textContent=due;
    }
    if (r.deadline) {
      const date=new Date(r.deadline);
      terms.append(node('small','','Due '+short.format(date)+' · '+clock.format(date)+' PT'));
    } else if(r.kind==='bounty' && !r.date) terms.append(node('small','','Check closing date'));
    const arrow=node('span','opArrow','↗');
    arrow.setAttribute('aria-hidden','true');
    row.append(src,detail,terms,arrow);
    return row;
  }
  function render() {
    const now=Date.now(), today=dayFormat.format(now);
    document.getElementById('sketchText').textContent=sketches[Math.floor(Date.parse(today)/86400000)%sketches.length];
    const unique=new Map(), sources=[];
    // Drop old snapshots if a publisher is offline or changes format.
    for (const name of ['Gnars DAO','POIDH','RACC']) {
      const group=data[name], stamp=Date.parse(group?.checked);
      if (!Array.isArray(group?.items) || !Number.isFinite(stamp) || now-stamp>3*86400000) continue;
      sources.push(stamp);
      for (const r of group.items) {
        if (!r || !Object.hasOwn(destinations,r.source) || !destinations[r.source].test(r.url)) continue;
        if (!['bounty','call'].includes(r.kind) || !r.title || unique.has(r.url)) continue;
        if (r.date && r.date<today) continue;
        if (r.deadline && !(Date.parse(r.deadline)>now)) continue;
        unique.set(r.url,name==='Gnars DAO' && r.source==='POIDH' ? {...r,via:'via Gnars DAO'} : r);
      }
    }
    const rows=[...unique.values()].sort((a,b)=>(a.deadline||a.date||'z').localeCompare(b.deadline||b.date||'z'));
    const matches=[...rows,...recurring].filter(r=>(filter==='all'||r.kind===filter) &&
      [r.title,r.source,r.via,r.medium,r.note,notes[r.url],r.repeat,r.reward].join(' ').toLowerCase().includes(find.value.trim().toLowerCase()));
    count.textContent=matches.length+(matches.length===1?' opportunity':' opportunities');
    checked.textContent=!loaded ? 'Checking boards…' : !sources.length ? 'Live listings unavailable. Visit the boards above.' :
      'Checked '+short.format(Math.min(...sources))+(sources.length<3?' · Partial update':' · Daily refresh');
    list.replaceChildren(...matches.map(item));
    if (!matches.length) list.append(node('p','',find.value.trim()?'No matches. Try a different word or filter.':
      'No current matches here. Visit the original boards above for more listings.'));
  }
  filters.forEach(button=>button.addEventListener('click',()=>{
    filter=button.dataset.type;
    filters.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    render();
  }));
  find.addEventListener('input',render);
  render();
  fetch('opportunities.json',{cache:'no-cache'}).then(res=>{
    if(!res.ok)throw Error();
    return res.json();
  }).then(result=>{data=result||{}}).catch(()=>{data={}}).finally(()=>{loaded=true;render()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) render()});
})();

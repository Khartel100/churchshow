// Search LRCLIB (a free community lyrics library) and import a song in one click.
(()=>{
const $=id=>document.getElementById(id);
const finder=$('finder'),q=$('fq'),results=$('fresults'),view=$('fview'),add=$('fadd'),status=$('fstatus');
let chosen=null,request=0;
$('fopen').onclick=()=>{finder.showModal();q.focus()};
$('fclose').onclick=()=>finder.close();
// Keys typed in this window must not move or clear the slides on stream.
finder.addEventListener('keydown',e=>e.stopPropagation());
// Keep the song's own verses; otherwise split into slides of four lines.
function slidesOf(text){text=text.replace(/\r/g,'').trim();
 return text.split(/\n\s*\n/).map(part=>{const lines=part.split('\n'),out=[];
  for(let i=0;i<lines.length;i+=4)out.push(lines.slice(i,i+4).join('\n'));return out.join('\n\n')}).join('\n\n')}
$('fform').onsubmit=async e=>{e.preventDefault();if(!q.value.trim())return;const n=++request;
 chosen=null;add.disabled=true;view.textContent='';results.textContent='';status.textContent='Searching…';
 try{const r=await fetch('https://lrclib.net/api/search?q='+encodeURIComponent(q.value));if(!r.ok)throw 0;
  const found=(await r.json()).filter(x=>x.plainLyrics).slice(0,20);if(n!==request)return;
  status.textContent=found.length?'Tap a result to read it.':'Nothing found. Try the title with the artist, or a line from the song.';
  found.forEach(x=>{const b=document.createElement('button');b.type='button';
   b.textContent=x.trackName+' · '+x.artistName;
   b.onclick=()=>{chosen=x;add.disabled=false;view.textContent=slidesOf(x.plainLyrics);view.scrollTop=0;
    [...results.children].forEach(c=>c.classList.toggle('on',c===b))};
   results.append(b)})}
 catch{if(n===request)status.textContent='Could not reach the lyrics service. Check the internet and try again.'}};
add.onclick=()=>{if(!chosen)return;
 const words=slidesOf(chosen.plainLyrics);let name=chosen.trackName.trim();
 if(songs.some(s=>s.title===name&&s.words!==words))name+=' ('+chosen.artistName+')';
 if(!songs.some(s=>s.title===name)){songs.push({title:name,words});post('/songs',songs)}
 $('search').value='';list();finder.close();
 [...$('list').children].find(b=>b.textContent===name)?.click()};

// Search Google in a second tab, highlight lyrics there, then click the bookmark.
$('fform').insertAdjacentHTML('afterend',`<div><button type="button" id="fgoogle">Search Google instead</button>
<a id="fmark" style="margin-left:12px;color:inherit;font-weight:600">Import to Church Screen</a>
<small>Once only: drag that link to your bookmarks bar (Ctrl+Shift+B shows it). Then highlight lyrics on any page and click the bookmark.</small></div>`);
$('fgoogle').onclick=()=>window.open('https://www.google.com/search?q='+encodeURIComponent((q.value+' lyrics').trim()),'lyricsweb');
const app=location.origin+location.pathname;
$('fmark').href='javascript:'+encodeURIComponent(`(()=>{const s=String(getSelection()).trim();if(!s){alert('Highlight the lyrics first, then click the bookmark.');return}window.open('${app}#import='+encodeURIComponent(JSON.stringify({t:document.title,w:s.slice(0,8000)})),'churchimport')})()`);
$('fmark').onclick=e=>{e.preventDefault();alert('Drag this link to your bookmarks bar. Use it while you are on a lyrics page.')};

document.body.insertAdjacentHTML('beforeend',`<dialog id="importer" style="width:min(560px,94vw);padding:16px;border:1px solid var(--line);border-radius:16px;background:var(--card);color:var(--ink)">
<h2>Import song</h2><label>Title<input id="ititle"></label>
<label>Lyrics<textarea id="iwords" rows="14"></textarea></label>
<small id="icount"></small><button id="isave">Save song</button> <button id="icancel">Cancel</button></dialog>`);
const box=$('importer'),name=$('ititle'),text=$('iwords');
box.addEventListener('keydown',e=>e.stopPropagation());
const count=()=>$('icount').textContent='Slides: '+(text.value.trim()?text.value.trim().split(/\n\s*\n/).length:0)+'. A blank line starts a new slide.';
text.oninput=count;
$('icancel').onclick=()=>box.close();
function incoming(){if(!location.hash.startsWith('#import='))return;
 try{const d=JSON.parse(decodeURIComponent(location.hash.slice(8)));
  name.value=String(d.t).replace(/\s*[-|–]\s*(Google Search|Google|AZLyrics.*|Genius.*)$/i,'').replace(/\blyrics\b/ig,'').replace(/\s+/g,' ').trim();
  // Section labels such as [Chorus] should not appear on stream.
  text.value=slidesOf(String(d.w).replace(/^\s*\[[^\]\n]*\]\s*$/gm,'').replace(/\n{3,}/g,'\n\n'));
  count();if(finder.open)finder.close();if(!box.open)box.showModal()}catch{alert('Could not read that song. Try highlighting it again.')}
 history.replaceState(null,'',location.pathname+location.search)}
$('isave').onclick=()=>{const t=name.value.trim(),words=text.value.trim();if(!t||!words){alert('Add a title and lyrics.');return}
 if(songs.some(s=>s.title===t)&&!confirm('Replace the existing song "'+t+'"?'))return;
 songs=songs.filter(s=>s.title!==t);songs.push({title:t,words});post('/songs',songs);
 $('search').value='';list();box.close();[...$('list').children].find(b=>b.textContent===t)?.click()};
// Keep other open tabs up to date, so one cannot overwrite a song saved in another.
addEventListener('storage',e=>{if(e.key==='songs'&&e.newValue){songs=JSON.parse(e.newValue);list()}});
addEventListener('hashchange',incoming);incoming();
})();

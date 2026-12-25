// Book and chapter suggestions, and quick typing for passages.
const BOOKS=('Genesis 50,Exodus 40,Leviticus 27,Numbers 36,Deuteronomy 34,Joshua 24,Judges 21,Ruth 4,1 Samuel 31,2 Samuel 24,1 Kings 22,2 Kings 25,1 Chronicles 29,2 Chronicles 36,Ezra 10,Nehemiah 13,Esther 10,Job 42,Psalms 150,Proverbs 31,Ecclesiastes 12,Song of Solomon 8,Isaiah 66,Jeremiah 52,Lamentations 5,Ezekiel 48,Daniel 12,Hosea 14,Joel 3,Amos 9,Obadiah 1,Jonah 4,Micah 7,Nahum 3,Habakkuk 3,Zephaniah 3,Haggai 2,Zechariah 14,Malachi 4,'+
'Matthew 28,Mark 16,Luke 24,John 21,Acts 28,Romans 16,1 Corinthians 16,2 Corinthians 13,Galatians 6,Ephesians 6,Philippians 4,Colossians 4,1 Thessalonians 5,2 Thessalonians 3,1 Timothy 6,2 Timothy 4,Titus 3,Philemon 1,Hebrews 13,James 5,1 Peter 5,2 Peter 3,1 John 5,2 John 1,3 John 1,Jude 1,Revelation 22')
 .split(',').map(x=>{const i=x.lastIndexOf(' ');return{name:x.slice(0,i),chapters:+x.slice(i+1)}});
const SHORT={mt:'Matthew',mk:'Mark',lk:'Luke',jn:'John',php:'Philippians',phm:'Philemon',jas:'James','1jn':'1 John','2jn':'2 John','3jn':'3 John'};
const ONE_CHAPTER={Obadiah:21,Philemon:25,'2 John':13,'3 John':14,Jude:25};
const key=s=>s.toLowerCase().replace(/[\s.]/g,'');
function matches(text){const k=key(text);if(!k)return[];
 const exact=BOOKS.find(b=>b.name===SHORT[k]||key(b.name)===k);
 const rest=BOOKS.filter(b=>b!==exact&&key(b.name).startsWith(k));
 return exact?[exact,...rest]:rest}
// "jn 3 16,18" becomes "John 3:16-18". Unknown input is returned unchanged.
function tidy(text){
 const m=text.trim().match(/^(.+?)\s*(\d+)(?:[\s:.]+(\d+)(?:[\s,-]+(\d+))?)?[\s:,-]*$/);
 const book=m&&matches(m[1])[0];if(!book)return text;
 let[,,c,v,end]=m;const last=ONE_CHAPTER[book.name];
 if(last&&!v){if(c==='1'){v=1;end=last}else{v=c;c=1}}
 return book.name+' '+c+(v?':'+v+(end?'-'+end:''):'')}

// Ewe and Twi are read from files under bibles/, one per book.
async function localPassage(text,code){
 const m=tidy(text).match(/^(.+?) (\d+)(?::(\d+)(?:-(\d+))?)?$/);
 const i=m?BOOKS.findIndex(b=>b.name===m[1]):-1;if(i<0)throw 0;
 const r=await fetch('bibles/'+code+'/'+i+'.json');if(!r.ok)throw 0;
 const chapter=+m[2],all=(await r.json())[chapter-1];if(!all)throw 0;
 const from=+(m[3]||1),to=+(m[4]||m[3]||all.length);
 const verses=all.map((t,n)=>({book_name:m[1],chapter,verse:n+1,text:t}))
  .filter(x=>x.verse>=from&&x.verse<=to&&x.text.trim());
 if(!verses.length)throw 0;
 return{reference:m[1]+' '+chapter+(m[3]?':'+from+(m[4]?'-'+to:''):''),verses}}

if(typeof document!=='undefined'){
 const box=document.getElementById('passage'),menu=document.getElementById('suggest');
 let items=[],at=0;
 const close=()=>{items=[];menu.textContent=''};
 const paint=()=>[...menu.children].forEach((b,i)=>b.classList.toggle('on',i===at));
 const pick=v=>{box.value=v;box.focus();update()};
 function update(){close();at=0;const t=box.value;
  const m=t.match(/^(.*[a-z]\.?)(?:\s+|(?=\d))(\d*)$/i);
  if(m){const book=matches(m[1])[0];if(!book)return;
   for(let c=1;c<=book.chapters&&items.length<12;c++)
    if(String(c).startsWith(m[2]))items.push({label:book.name+' '+c,value:book.name+' '+c+':'})}
  else if(!/[a-z]\.?\s*\d/i.test(t))items=matches(t).slice(0,8).map(b=>({label:b.name,value:b.name+' '}));
  items.forEach(x=>{const b=document.createElement('button');b.textContent=x.label;b.tabIndex=-1;
   b.onmousedown=e=>e.preventDefault();b.onclick=()=>pick(x.value);menu.append(b)});paint()}
 box.addEventListener('input',()=>{const pos=box.selectionStart;
  let t=box.value.replace(/,/g,'-');
  t=t.replace(/([a-z]\.?\s*\d+) +$/i,'$1:');
  if(t!==box.value){box.value=t;box.setSelectionRange(pos,pos)}
  update()});
 box.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&/\d$|[:-]$/.test(box.value.trim())){box.value=tidy(box.value);close();return}
  if(!items.length)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();at=(at+(e.key==='ArrowDown'?1:items.length-1))%items.length;paint()}
  else if(e.key==='Tab'||e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();pick(items[at].value)}});
 box.addEventListener('blur',close);
}

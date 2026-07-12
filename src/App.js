import React from 'react';
import { SESSION, load, save, getApiKey } from './lib/storage.js';
import { supabase } from './lib/supabase.js';
import * as db from './lib/db.js';
import { sm2, uid, isDue } from './lib/srs.js';
import { htmlToText, callClaude, parseJsonArray, chunkText, sliceBySubtopics } from './lib/ai.js';
import { SYSTEM_PROMPT, MAP_PROMPT, EXERCISE_PROMPT } from './lib/prompts.js';
import { Ico, I } from './components/icons.js';
import { RichEditor } from './components/RichEditor.js';
import { CardRow } from './components/CardRow.js';
import { ApiModal } from './components/ApiModal.js';
import { ReviewScreen } from './components/ReviewScreen.js';
import { ExTable, ExerciseView, validEx } from './components/exercises.js';
import { InlineAdd } from './components/InlineAdd.js';
import { LoginScreen } from './components/LoginScreen.js';

var h = React.createElement;
var useState = React.useState;
var useEffect = React.useEffect;
var useRef = React.useRef;

var MOBILE_Q = '(max-width: 700px)';
function useIsMobile() {
  var s = useState(window.matchMedia(MOBILE_Q).matches);
  useEffect(function(){
    var mq = window.matchMedia(MOBILE_Q);
    var fn = function(e){ s[1](e.matches); };
    mq.addEventListener('change', fn);
    return function(){ mq.removeEventListener('change', fn); };
  },[]);
  return s[0];
}

export function App() {
  var ssn = useState(undefined); var session = ssn[0]; var setSession = ssn[1];
  var sd = useState(null); var data = sd[0]; var setData = sd[1];
  var sc = useState([]); var cards = sc[0]; var setCards = sc[1];
  var ssel = useState(null); var sel = ssel[0]; var setSel = ssel[1];
  var sex = useState({}); var expanded = sex[0]; var setExpanded = sex[1];
  var stab = useState('notes'); var tab = stab[0]; var setTab = stab[1];
  var srs = useState(null); var reviewScope = srs[0]; var setReviewScope = srs[1];
  var sgen = useState(false); var generating = sgen[0]; var setGenerating = sgen[1];
  var sapi = useState(getApiKey()); var apiKey = sapi[0]; var setApiKey = sapi[1];
  var smod = useState(false); var showModal = smod[0]; var setShowModal = smod[1];
  var sadc = useState(false); var addingComp = sadc[0]; var setAddingComp = sadc[1];
  var sass = useState(null); var addingSS = sass[0]; var setAddingSS = sass[1];
  var snn = useState(''); var newName = snn[0]; var setNewName = snn[1];
  var sexs = useState([]); var exs = sexs[0]; var setExs = sexs[1];
  var soe = useState(null); var openExId = soe[0]; var setOpenExId = soe[1];
  var sxg = useState(false); var exGen = sxg[0]; var setExGen = sxg[1];
  var importRef = useRef(null);
  var saveTimer = useRef(null);
  var isMobile = useIsMobile();
  // Sidebar: starts open on desktop, hidden on mobile; resets when crossing the breakpoint
  var smenu = useState(!window.matchMedia(MOBILE_Q).matches); var menuOpen = smenu[0]; var setMenuOpen = smenu[1];
  useEffect(function(){ setMenuOpen(!isMobile); },[isMobile]);

  useEffect(function(){
    supabase.auth.getSession().then(function(r){ setSession(r.data.session); });
    var sub = supabase.auth.onAuthStateChange(function(_ev, s){
      setSession(s);
      if (!s) { setData(null); setSel(null); }
    });
    return function(){ sub.data.subscription.unsubscribe(); };
  },[]);

  useEffect(function(){
    if (!session) return;
    db.fetchAll().then(function(all){
      setData(all.data);
      setCards(all.cards);
      setExs(all.exs);
      // Restore where you left off: expanded tree, selected skillset, active tab.
      // On a phone with cards due, land on the review CTA instead — open → review → close.
      var sess = load(SESSION);
      var reviewFirst = window.matchMedia(MOBILE_Q).matches && all.cards.filter(isDue).length > 0;
      if (sess) {
        if (sess.expanded) setExpanded(sess.expanded);
        if (sess.tab && !reviewFirst) setTab(sess.tab);
        if (sess.selId && !reviewFirst) {
          for (var i = 0; i < all.data.competencies.length; i++) {
            var ss = all.data.competencies[i].skillsets.find(function(s){ return s.id === sess.selId; });
            if (ss) { setSel(ss); break; }
          }
        }
      }
    }).catch(function(e){ alert('Failed to load your data: '+e.message); });
  },[session && session.user.id]);

  useEffect(function(){
    if (!data) return;
    save(SESSION, { selId: sel ? sel.id : null, tab: tab, expanded: expanded });
  },[sel,tab,expanded]);

  // Writes are optimistic: state updates immediately, the Supabase write runs behind it.
  function sync(p){ Promise.resolve(p).catch(function(e){ alert('Sync error — that change may not have saved: '+e.message); }); }

  if (session === undefined) return h('div',{style:{display:'flex',alignItems:'center',justifyContent:'center',height:'100%',color:'var(--text2)',fontFamily:'var(--mono)',fontSize:13}},'Loading…');
  if (!session) return h(LoginScreen);
  if (!data) return h('div',{style:{display:'flex',alignItems:'center',justifyContent:'center',height:'100%',color:'var(--text2)',fontFamily:'var(--mono)',fontSize:13}},'Loading your data…');

  var totalDue = cards.filter(isDue).length;
  function dueIn(ids){ return cards.filter(function(c){return ids.indexOf(c.skillsetId)>=0&&isDue(c);}).length; }

  function addComp(){
    if (!newName.trim()) return;
    var comp={id:uid(),name:newName.trim(),skillsets:[],created:Date.now()};
    var d={competencies:data.competencies.concat([comp])};
    setData(d);sync(db.insertComp(comp));setNewName('');setAddingComp(false);
  }
  function delComp(cid){
    var comp=data.competencies.find(function(c){return c.id===cid;});
    var d={competencies:data.competencies.filter(function(c){return c.id!==cid;})};
    setData(d);sync(db.deleteComp(cid)); // cascade removes skillsets, cards, exercises
    if(sel&&comp&&comp.skillsets.find(function(s){return s.id===sel.id;}))setSel(null);
    var ids=comp?comp.skillsets.map(function(s){return s.id;}):[];
    setCards(cards.filter(function(c){return ids.indexOf(c.skillsetId)<0;}));
    setExs(exs.filter(function(r){return ids.indexOf(r.skillsetId)<0;}));
  }
  function addSS(compId){
    if (!newName.trim()) return;
    var ss={id:uid(),name:newName.trim(),notes:'',created:Date.now()};
    var d={competencies:data.competencies.map(function(c){return c.id===compId?Object.assign({},c,{skillsets:c.skillsets.concat([ss])}):c;})};
    setData(d);sync(db.insertSkillset(compId,ss));setNewName('');setAddingSS(null);
  }
  function delSS(compId,ssId){
    var d={competencies:data.competencies.map(function(c){return c.id===compId?Object.assign({},c,{skillsets:c.skillsets.filter(function(s){return s.id!==ssId;})}):c;})};
    setData(d);sync(db.deleteSkillset(ssId)); // cascade removes cards and exercises
    if(sel&&sel.id===ssId)setSel(null);
    setCards(cards.filter(function(c){return c.skillsetId!==ssId;}));
    setExs(exs.filter(function(r){return r.skillsetId!==ssId;}));
  }
  function saveNotes(ssId,html){
    var d={competencies:data.competencies.map(function(c){return Object.assign({},c,{skillsets:c.skillsets.map(function(s){return s.id===ssId?Object.assign({},s,{notes:html}):s;})});})};
    setData(d);
    if(sel&&sel.id===ssId)setSel(function(s){return Object.assign({},s,{notes:html});});
    clearTimeout(saveTimer.current);
    saveTimer.current=setTimeout(function(){sync(db.updateNotes(ssId,html));},500);
  }

  async function generateCards(){
    if(!sel)return;
    var key=apiKey||getApiKey(); // only used by the local-dev fallback
    var currentSel=sel;
    var text=htmlToText(currentSel.notes);
    if(text.length<20){alert('Please add some notes first.');return;}
    var existing=cards.filter(function(c){return c.skillsetId===currentSel.id;});
    if(existing.length&&!confirm('This skillset already has '+existing.length+' cards. Generating replaces them and resets their review progress. Continue?'))return;

    setGenerating({phase:'map',done:0,total:0,label:''});
    try{
      // Pass 1: map the material into subtopics (short notes skip straight to one segment)
      var segments=null;
      if(text.length<=7000){
        segments=[{name:'',text:text}];
      }else{
        try{
          var map=parseJsonArray(await callClaude(key,MAP_PROMPT,'Split this study material into subtopics.\n\n'+text,2000));
          segments=sliceBySubtopics(text,map);
        }catch(e){/* fall through to mechanical chunking */}
        if(!segments||!segments.length)segments=chunkText(text);
      }
      var finalSegs=[];
      segments.forEach(function(s){
        if(s.text.length>12000){
          chunkText(s.text,8000).forEach(function(c,k){finalSegs.push({name:(s.name?s.name+' ':'Part ')+'('+(k+1)+')',text:c.text});});
        }else finalSegs.push(s);
      });

      // Pass 2: exhaustive cards per subtopic, one call each
      var newCards=[],failures=[],posBase=Date.now();
      for(var i=0;i<finalSegs.length;i++){
        var seg=finalSegs[i];
        setGenerating({phase:'gen',done:i,total:finalSegs.length,label:seg.name});
        var prompt='Generate flashcards for the skillset "'+currentSel.name+'"'+(seg.name?', subtopic "'+seg.name+'"':'')+'. Cover EVERY piece of information below.\n\nNotes:\n'+seg.text;
        var parsed=null;
        for(var attempt=0;attempt<2&&!parsed;attempt++){
          try{parsed=parseJsonArray(await callClaude(key,SYSTEM_PROMPT,prompt,8000));}
          catch(e){if(attempt===1)failures.push(seg.name||('part '+(i+1)));}
        }
        if(!parsed)continue;
        parsed.forEach(function(c){
          newCards.push({id:uid(),front:c.front||'',back:c.back||'',type:c.type||'Fact',subtopic:seg.name||'',skillsetId:currentSel.id,repetitions:0,ease:2.5,interval:0,due:Date.now(),pos:posBase+newCards.length,created:Date.now()});
        });
      }
      if(!newCards.length)throw new Error(failures.length?'All subtopics failed — try again.':'No cards were generated.');
      await db.replaceCards(currentSel.id,newCards);
      setCards(function(prev){
        var kept=prev.filter(function(c){return c.skillsetId!==currentSel.id;});
        return kept.concat(newCards);
      });
      setGenerating(false);
      if(failures.length)alert('Generated '+newCards.length+' cards, but these subtopics failed and are missing: '+failures.join(', ')+'. Generate again to retry (it will rebuild the full set).');
    }catch(e){
      alert('Error generating cards: '+e.message);
      setGenerating(false);
    }
  }

  function rateCard(cardId,q){
    var c=cards.find(function(x){return x.id===cardId;});
    if(!c)return;
    var n=sm2(c,q);
    setCards(function(prev){return prev.map(function(x){return x.id===cardId?n:x;});});
    sync(db.updateCard(cardId,{repetitions:n.repetitions,ease:n.ease,interval:n.interval,due:n.due}));
  }

  async function genPracticeSet(){
    if(!sel||exGen)return;
    var key=apiKey||getApiKey(); // only used by the local-dev fallback
    var currentSel=sel;
    var text=htmlToText(currentSel.notes);
    if(text.length<20){alert('Please add some notes first.');return;}
    setExGen('set');
    try{
      var raw=await callClaude(key,EXERCISE_PROMPT,'Create a practice set of 4 exercises (mostly "calc" where the material contains numerical methods, plus 1–2 "mcq") for the topic "'+currentSel.name+'", spread across the different methods in the material.\n\nStudy material:\n'+text,8000);
      var posBase=Date.now();
      var recs=parseJsonArray(raw).filter(validEx).map(function(x,i){return {id:uid(),skillsetId:currentSel.id,ex:x,status:'todo',pos:posBase+i,created:Date.now()};});
      if(!recs.length)throw new Error('No usable exercises in the response — try again.');
      await db.insertExercises(recs);
      setExs(function(prev){return prev.concat(recs);});
    }catch(e){alert('Error generating exercises: '+e.message);}
    setExGen(false);
  }

  async function genVariant(rec){
    if(exGen)return;
    var key=apiKey||getApiKey(); // only used by the local-dev fallback
    setExGen('variant');
    try{
      var raw=await callClaude(key,EXERCISE_PROMPT,'Here is an existing exercise:\n'+JSON.stringify(rec.ex)+'\n\nCreate ONE new exercise testing the SAME method with different figures and, where sensible, a different angle (change which values are given and which must be found). Return a JSON array containing exactly one exercise object.',4000);
      var parsed=parseJsonArray(raw).filter(validEx);
      if(!parsed.length)throw new Error('No usable exercise in the response — try again.');
      // pos slots the variant right after its source in the ordering
      var si=exs.findIndex(function(r){return r.id===rec.id;});
      var srcPos=si>=0?(exs[si].pos||0):Date.now();
      var nextPos=si>=0&&exs[si+1]&&exs[si+1].pos!=null?exs[si+1].pos:null;
      var nr={id:uid(),skillsetId:rec.skillsetId,ex:parsed[0],status:'todo',pos:nextPos!=null?(srcPos+nextPos)/2:srcPos+1000,created:Date.now()};
      await db.insertExercise(nr);
      setExs(function(prev){
        var i=prev.findIndex(function(r){return r.id===rec.id;});
        var u=prev.slice();u.splice(i<0?u.length:i+1,0,nr);return u;
      });
      setOpenExId(nr.id);
    }catch(e){alert('Error generating exercise: '+e.message);}
    setExGen(false);
  }

  function updateEx(id,patch){
    setExs(function(prev){return prev.map(function(r){return r.id===id?Object.assign({},r,patch):r;});});
    sync(db.updateExercise(id,patch));
  }
  function delEx(id){
    if(openExId===id)setOpenExId(null);
    setExs(function(prev){return prev.filter(function(r){return r.id!==id;});});
    sync(db.deleteExercise(id));
  }

  function exportData(){
    var blob=new Blob([JSON.stringify({version:2,exportedAt:new Date().toISOString(),data:data,cards:cards,exercises:exs},null,2)],{type:'application/json'});
    var url=URL.createObjectURL(blob);
    var a=document.createElement('a');
    a.href=url;a.download='cima-backup-'+new Date().toISOString().slice(0,10)+'.json';
    a.click();URL.revokeObjectURL(url);
  }
  function importData(e){
    var file=e.target.files[0];if(!file)return;
    var r=new FileReader();
    r.onload=function(ev){
      try{
        var bk=JSON.parse(ev.target.result);
        if(!bk.data||!bk.cards)throw new Error('Invalid backup file');
        if(!confirm('Replace all current notes and cards with this backup?'))return;
        db.wipeAndImport(bk).then(function(all){
          setData(all.data);setCards(all.cards);setExs(all.exs);
          setSel(null);setOpenExId(null);alert('Import successful!');
        }).catch(function(err){alert('Import failed: '+err.message);});
      }catch(err){alert('Import failed: '+err.message);}
    };
    r.readAsText(file);e.target.value='';
  }

  // Stretch: flag weak AI output (with an optional reason) into the reports table
  // so generation prompts can be tuned on real failures. Returns false if cancelled.
  function reportItem(kind,itemId,ssId,snapshot){
    var reason=prompt('What’s wrong with this '+kind+'? (optional — reports are logged so the AI prompts can be improved)');
    if(reason===null)return false;
    var name='';
    data.competencies.forEach(function(c){var s=c.skillsets.find(function(x){return x.id===ssId;});if(s)name=s.name;});
    sync(db.insertReport({id:uid(),kind:kind,itemId:itemId,skillsetName:name,snapshot:snapshot,reason:reason.trim(),created:Date.now()}));
    return true;
  }

  function reviewCards(scope){
    if(scope==='all')return cards;
    var comp,ssIds;
    if(scope.type==='comp'){
      comp=data.competencies.find(function(c){return c.id===scope.id;});
      if(!comp)return[];
      ssIds=comp.skillsets.map(function(s){return s.id;});
      return cards.filter(function(c){return ssIds.indexOf(c.skillsetId)>=0;});
    }
    if(scope.type==='ss')return cards.filter(function(c){return c.skillsetId===scope.id;});
    return[];
  }

  if(reviewScope)return h('div',{style:{height:'100%',background:'var(--bg)'}},
    h(ReviewScreen,{cards:reviewCards(reviewScope),onRate:rateCard,onExit:function(){setReviewScope(null);},
      onReport:function(card){return reportItem('card',card.id,card.skillsetId,{front:card.front,back:card.back,type:card.type,subtopic:card.subtopic});}})
  );

  var ssCards=sel?cards.filter(function(c){return c.skillsetId===sel.id;}):[];
  var ssDue=ssCards.filter(isDue).length;
  var ssExs=sel?exs.filter(function(r){return r.skillsetId===sel.id;}):[];

  function closeMenu(){ if(isMobile) setMenuOpen(false); }

  return h('div',{style:{display:'flex',height:'100%',overflow:'hidden'}},
    showModal&&h(ApiModal,{onSave:function(k){setApiKey(k);setShowModal(false);}}),

    // ── Sidebar: fixed column on desktop, slide-over on mobile ──
    isMobile&&menuOpen&&h('div',{className:'backdrop',onClick:function(){setMenuOpen(false);}}),
    h('div',{className:'sidebar '+(menuOpen?'open':'closed')},
      h('div',{style:{padding:'16px 16px 12px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center'}},
        h('div',{style:{flex:1}},
          h('div',{style:{fontFamily:'var(--mono)',fontSize:10,letterSpacing:2,color:'var(--accent)',textTransform:'uppercase',marginBottom:3}},'CIMA FLP'),
          h('div',{style:{fontSize:15,fontWeight:600}},'Revision Hub')
        ),
        h('button',{className:'btn',style:{padding:8},title:'Hide sidebar',onClick:function(){setMenuOpen(false);}},h(Ico,{path:isMobile?I.x:I.chevL,size:18}))
      ),
      totalDue>0&&h('button',{onClick:function(){closeMenu();setReviewScope('all');},style:{margin:'10px 12px 4px',padding:'9px 14px',borderRadius:8,border:'1px solid rgba(124,106,247,.3)',background:'rgba(124,106,247,.1)',color:'var(--accent2)',fontWeight:600,fontSize:12,display:'flex',alignItems:'center',gap:8}},
        h(Ico,{path:I.review,size:13}),'Review All Due',
        h('span',{style:{marginLeft:'auto',background:'var(--accent)',color:'#fff',borderRadius:20,padding:'1px 7px',fontSize:11}},totalDue)
      ),
      h('div',{style:{flex:1,overflowY:'auto',padding:'8px 0'}},
        data.competencies.map(function(comp){
          var compDue=dueIn(comp.skillsets.map(function(s){return s.id;}));
          var isExp=!!expanded[comp.id];
          return h('div',{key:comp.id},
            h('div',{style:{display:'flex',alignItems:'center',padding:'6px 8px 6px 10px',margin:'1px 6px',borderRadius:6,cursor:'pointer'},
              onMouseEnter:function(e){e.currentTarget.style.background='var(--surface2)';},
              onMouseLeave:function(e){e.currentTarget.style.background='transparent';}},
              h('span',{onClick:function(){setExpanded(function(ex){var n=Object.assign({},ex);n[comp.id]=!ex[comp.id];return n;});},style:{marginRight:4,color:'var(--text3)',flexShrink:0,display:'inline-flex'}},h(Ico,{path:isExp?I.chevD:I.chevR,size:13})),
              h('span',{onClick:function(){setExpanded(function(ex){var n=Object.assign({},ex);n[comp.id]=!ex[comp.id];return n;});},style:{flex:1,fontSize:11,fontWeight:700,color:'var(--text)',userSelect:'none',textTransform:'uppercase',letterSpacing:.5}},comp.name),
              compDue>0&&h('span',{style:{background:'var(--accent)',color:'#fff',borderRadius:20,padding:'1px 6px',fontSize:10,marginRight:4}},compDue),
              h('span',{style:{display:'inline-flex',gap:2}},
                h('button',{className:'btn',style:{padding:'2px 4px'},title:'Review comp',onClick:function(e){e.stopPropagation();closeMenu();setReviewScope({type:'comp',id:comp.id});}},h(Ico,{path:I.review,size:11})),
                h('button',{className:'btn',style:{padding:'2px 4px',color:'var(--red)'},title:'Delete',onClick:function(e){e.stopPropagation();if(confirm('Delete competency and all skillsets?'))delComp(comp.id);}},h(Ico,{path:I.trash,size:11}))
              )
            ),
            isExp&&h('div',{style:{paddingLeft:16}},
              comp.skillsets.map(function(ss){
                var ssDueBadge=dueIn([ss.id]);
                var active=sel&&sel.id===ss.id;
                return h('div',{key:ss.id,
                  style:{display:'flex',alignItems:'center',padding:'5px 8px',borderRadius:6,margin:'1px 6px',cursor:'pointer',borderLeft:active?'2px solid var(--accent)':'2px solid transparent',background:active?'rgba(124,106,247,.15)':'transparent'},
                  onClick:function(){setSel(ss);setTab('notes');closeMenu();},
                  onMouseEnter:function(e){if(!active)e.currentTarget.style.background='var(--surface2)';},
                  onMouseLeave:function(e){e.currentTarget.style.background=active?'rgba(124,106,247,.15)':'transparent';}},
                  h('span',{style:{flex:1,fontSize:12,color:active?'var(--accent2)':'var(--text2)',userSelect:'none'}},ss.name),
                  ssDueBadge>0&&h('span',{style:{background:'rgba(124,106,247,.25)',color:'var(--accent2)',borderRadius:20,padding:'1px 5px',fontSize:10,marginRight:3}},ssDueBadge),
                  h('span',{style:{display:'inline-flex',gap:2},onClick:function(e){e.stopPropagation();}},
                    h('button',{className:'btn',style:{padding:'2px 3px'},onClick:function(){closeMenu();setReviewScope({type:'ss',id:ss.id});}},h(Ico,{path:I.review,size:10})),
                    h('button',{className:'btn',style:{padding:'2px 3px',color:'var(--red)'},onClick:function(){if(confirm('Delete this skillset?'))delSS(comp.id,ss.id);}},h(Ico,{path:I.trash,size:10}))
                  )
                );
              }),
              addingSS===comp.id
                ?h(InlineAdd,{value:newName,onChange:setNewName,onAdd:function(){addSS(comp.id);},onCancel:function(){setAddingSS(null);},placeholder:'Skillset name…'})
                :h('button',{onClick:function(){setAddingSS(comp.id);setNewName('');},style:{display:'flex',alignItems:'center',gap:6,padding:'5px 10px',width:'100%',background:'transparent',border:'none',color:'var(--text3)',fontSize:12,borderRadius:6},
                    onMouseEnter:function(e){e.currentTarget.style.color='var(--text2)';},onMouseLeave:function(e){e.currentTarget.style.color='var(--text3)';}},
                  h(Ico,{path:I.plus,size:12}),' Add skillset')
            )
          );
        }),
        addingComp
          ?h('div',{style:{padding:'6px 12px'}},h(InlineAdd,{value:newName,onChange:setNewName,onAdd:addComp,onCancel:function(){setAddingComp(false);},placeholder:'Competency name…'}))
          :h('button',{onClick:function(){setAddingComp(true);setNewName('');},style:{display:'flex',alignItems:'center',gap:6,padding:'8px 16px',width:'100%',background:'transparent',border:'none',color:'var(--text3)',fontSize:12},
              onMouseEnter:function(e){e.currentTarget.style.color='var(--text2)';},onMouseLeave:function(e){e.currentTarget.style.color='var(--text3)';}},
            h(Ico,{path:I.plus,size:12}),' Add competency')
      ),
      h('div',{style:{borderTop:'1px solid var(--border)',padding:'10px 12px',display:'flex',flexDirection:'column',gap:6}},
        h('div',{style:{display:'flex',gap:6}},
          h('button',{onClick:exportData,style:{flex:1,padding:'7px 8px',borderRadius:7,border:'1px solid var(--border)',background:'transparent',color:'var(--text2)',fontSize:11,fontFamily:'var(--mono)',display:'flex',alignItems:'center',justifyContent:'center',gap:5}},h(Ico,{path:I.dl,size:11}),' Export'),
          h('button',{onClick:function(){importRef.current&&importRef.current.click();},style:{flex:1,padding:'7px 8px',borderRadius:7,border:'1px solid var(--border)',background:'transparent',color:'var(--text2)',fontSize:11,fontFamily:'var(--mono)',display:'flex',alignItems:'center',justifyContent:'center',gap:5}},h(Ico,{path:I.ul,size:11}),' Import'),
          h('input',{ref:importRef,type:'file',accept:'.json',style:{display:'none'},onChange:importData})
        ),
        h('button',{onClick:function(){setShowModal(true);},style:{width:'100%',padding:'7px 10px',borderRadius:7,border:'1px solid var(--border)',background:'transparent',color:'var(--text2)',fontSize:11,fontFamily:'var(--mono)',display:'flex',alignItems:'center',gap:6}},'⚙ API Key'+(apiKey?' ✓':'')),
        h('button',{onClick:function(){supabase.auth.signOut();},title:session.user.email,style:{width:'100%',padding:'7px 10px',borderRadius:7,border:'1px solid var(--border)',background:'transparent',color:'var(--text3)',fontSize:11,fontFamily:'var(--mono)',display:'flex',alignItems:'center',gap:6,overflow:'hidden'}},
          h('span',{style:{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}},'↪ Sign out · '+session.user.email))
      )
    ),

    // ── Main ──
    h('div',{style:{flex:1,display:'flex',flexDirection:'column',overflow:'hidden',background:'var(--bg)',minWidth:0,position:'relative'}},
      // Desktop: floating ☰ to bring the sidebar back when it's collapsed and no header is showing
      !isMobile&&!menuOpen&&!sel&&h('button',{className:'btn',title:'Show sidebar',style:{position:'absolute',top:10,left:10,zIndex:5,padding:8,border:'1px solid var(--border)',background:'var(--surface)'},onClick:function(){setMenuOpen(true);}},h(Ico,{path:I.menu,size:18})),
      isMobile&&h('div',{className:'mobile-topbar'},
        h('button',{className:'btn',style:{padding:8,flexShrink:0},onClick:function(){setMenuOpen(true);}},h(Ico,{path:I.menu,size:20})),
        h('div',{style:{flex:1,fontSize:15,fontWeight:600,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}},sel?sel.name:'Revision Hub'),
        totalDue>0&&h('button',{onClick:function(){setReviewScope('all');},style:{border:'none',background:'var(--accent)',color:'#fff',borderRadius:20,padding:'5px 13px',fontSize:12,fontWeight:700,flexShrink:0}},totalDue+' due')
      ),
      !sel
        ?h('div',{style:{display:'flex',alignItems:'center',justifyContent:'center',flex:1,flexDirection:'column',gap:12,color:'var(--text3)',padding:24}},
            isMobile&&totalDue>0
              ?[
                h('div',{key:'i',style:{fontSize:36}},'🎯'),
                h('button',{key:'go',onClick:function(){setReviewScope('all');},style:{padding:'18px 36px',borderRadius:14,border:'none',background:'var(--accent)',color:'#fff',fontWeight:700,fontSize:17,display:'flex',alignItems:'center',gap:10}},
                  h(Ico,{path:I.review,size:16}),'Review '+totalDue+' due'),
                h('button',{key:'br',onClick:function(){setMenuOpen(true);},style:{marginTop:4,padding:'11px 22px',borderRadius:10,border:'1px solid var(--border)',background:'transparent',color:'var(--text2)',fontSize:14}},'Browse topics')
              ]
              :[
                h('div',{key:'i',style:{fontSize:32}},'📚'),
                h('div',{key:'t',style:{fontSize:15,fontWeight:500,color:'var(--text2)'}},isMobile?'No cards due right now':'Select a skillset to begin'),
                isMobile
                  ?h('button',{key:'br',onClick:function(){setMenuOpen(true);},style:{marginTop:4,padding:'11px 22px',borderRadius:10,border:'1px solid var(--border)',background:'transparent',color:'var(--text2)',fontSize:14}},'Browse topics')
                  :h('div',{key:'s',style:{fontSize:12}},'Or add a competency in the sidebar')
              ]
          )
        :h('div',{style:{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}},
            h('div',{style:{borderBottom:'1px solid var(--border)',padding:isMobile?0:(menuOpen?'0 24px':'0 24px 0 16px'),display:'flex',alignItems:'center',background:'var(--surface)',flexShrink:0}},
              !isMobile&&!menuOpen&&h('button',{className:'btn',title:'Show sidebar',style:{padding:8,marginRight:8},onClick:function(){setMenuOpen(true);}},h(Ico,{path:I.menu,size:18})),
              !isMobile&&h('div',{style:{flex:1,padding:'14px 0',fontSize:16,fontWeight:600}},sel.name),
              h('div',{style:{display:'flex',gap:2,flex:isMobile?1:'initial'}},
                [['notes','Notes'],['cards','Cards ('+ssCards.length+')'],['practice','Practice ('+ssExs.length+')']].map(function(t){
                  return h('button',{key:t[0],onClick:function(){setTab(t[0]);},style:{flex:isMobile?1:'initial',padding:isMobile?'12px 4px':'8px 16px',border:'none',background:'transparent',borderBottom:tab===t[0]?'2px solid var(--accent)':'2px solid transparent',color:tab===t[0]?'var(--accent2)':'var(--text2)',fontWeight:tab===t[0]?600:400,fontSize:13,cursor:'pointer'}},t[1]);
                })
              )
            ),
            tab==='notes'&&h('div',{style:{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}},
              h(RichEditor,{key:sel.id,html:sel.notes||'',onBlur:function(html){saveNotes(sel.id,html);}})
            ),
            tab==='cards'&&h('div',{style:{flex:1,overflowY:'auto',padding:isMobile?14:24,display:'flex',flexDirection:'column',gap:16}},
              h('div',{style:{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}},
                h('button',{onClick:generateCards,disabled:!!generating,style:{padding:'9px 18px',borderRadius:8,border:'none',background:generating?'var(--surface2)':'var(--accent)',color:generating?'var(--text3)':'#fff',fontWeight:600,fontSize:13,display:'flex',alignItems:'center',gap:8}},
                  h(Ico,{path:I.brain,size:14}),
                  generating
                    ?(generating.phase==='map'
                      ?'Mapping subtopics…'
                      :'Generating '+(generating.done+1)+'/'+generating.total+(generating.label?' — '+generating.label:'')+'…')
                    :'Generate from Notes'),
                ssDue>0&&h('button',{onClick:function(){setReviewScope({type:'ss',id:sel.id});},style:{padding:'9px 18px',borderRadius:8,border:'1px solid var(--border)',background:'transparent',color:'var(--text2)',fontSize:13,display:'flex',alignItems:'center',gap:8}},
                  h(Ico,{path:I.review,size:13}),'Review Due ('+ssDue+')')
              ),
              ssCards.length===0&&h('div',{style:{color:'var(--text3)',fontSize:13,paddingTop:8}},'No cards yet — add notes and click Generate.'),
              (function(){
                // Coverage view: group cards by subtopic, in generation order
                var order=[],groups={};
                ssCards.forEach(function(c){var k=c.subtopic||'';if(!(k in groups)){groups[k]=[];order.push(k);}groups[k].push(c);});
                function rows(list){return list.map(function(card){
                  return h(CardRow,{key:card.id,card:card,
                    onUpdate:function(updates){setCards(function(prev){return prev.map(function(c){return c.id===card.id?Object.assign({},c,updates):c;});});sync(db.updateCard(card.id,updates));},
                    onDelete:function(){setCards(function(prev){return prev.filter(function(c){return c.id!==card.id;});});sync(db.deleteCard(card.id));}
                  });
                });}
                if(order.length<=1&&order[0]==='')return rows(ssCards);
                return order.map(function(k){
                  var g=groups[k],gDue=g.filter(isDue).length;
                  return h('div',{key:k||'general'},
                    h('div',{style:{display:'flex',alignItems:'baseline',gap:8,margin:'6px 0 8px',paddingBottom:4,borderBottom:'1px solid var(--border)'}},
                      h('span',{style:{fontFamily:'var(--mono)',fontSize:11,letterSpacing:1,textTransform:'uppercase',color:'var(--accent2)',fontWeight:600}},k||'General'),
                      h('span',{style:{fontFamily:'var(--mono)',fontSize:10,color:'var(--text3)'}},g.length+' cards'+(gDue?' · '+gDue+' due':''))
                    ),
                    rows(g)
                  );
                });
              })()
            ),
            tab==='practice'&&h('div',{style:{flex:1,overflowY:'auto',padding:isMobile?14:24,display:'flex',flexDirection:'column',gap:14}},
              (function(){
                var open=ssExs.find(function(r){return r.id===openExId;});
                if(open)return h(ExerciseView,{key:open.id,rec:open,busy:!!exGen,
                  onStatus:function(st){updateEx(open.id,{status:st});},
                  onVariant:function(){genVariant(open);},
                  onReport:function(){return reportItem('exercise',open.id,open.skillsetId,open.ex);},
                  onBack:function(){setOpenExId(null);}});
                return h('div',{style:{display:'flex',flexDirection:'column',gap:14}},
                  h('div',{style:{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}},
                    h('button',{onClick:genPracticeSet,disabled:!!exGen,style:{padding:'9px 18px',borderRadius:8,border:'none',background:exGen?'var(--surface2)':'var(--accent)',color:exGen?'var(--text3)':'#fff',fontWeight:600,fontSize:13,display:'flex',alignItems:'center',gap:8}},
                      h(Ico,{path:I.brain,size:14}),exGen?'Creating practice set…':'Give me a practice set'),
                    ssExs.length>0&&h('span',{style:{fontFamily:'var(--mono)',fontSize:11,color:'var(--text3)'}},
                      ssExs.filter(function(r){return r.status==='correct';}).length+' right · '+
                      ssExs.filter(function(r){return r.status==='incorrect';}).length+' wrong · '+
                      ssExs.filter(function(r){return r.status==='todo';}).length+' to do')
                  ),
                  ssExs.length===0&&h('div',{style:{color:'var(--text3)',fontSize:13}},'No exercises yet — generate a practice set to drill this topic\'s methods with fresh numbers each time.'),
                  ssExs.map(function(r){
                    var icon=r.status==='correct'?['✓','var(--green)']:r.status==='incorrect'?['✗','var(--red)']:['○','var(--text3)'];
                    var isMcq=r.ex.kind==='mcq';
                    return h('div',{key:r.id,className:'fade-up',onClick:function(){setOpenExId(r.id);},
                      style:{display:'flex',alignItems:'center',gap:12,background:'var(--surface2)',border:'1px solid var(--border)',borderRadius:10,padding:'12px 14px',cursor:'pointer'}},
                      h('span',{style:{color:icon[1],fontWeight:700,width:14,flexShrink:0}},icon[0]),
                      h('span',{style:{fontSize:9,fontWeight:700,letterSpacing:1,textTransform:'uppercase',padding:'2px 7px',borderRadius:20,fontFamily:'var(--mono)',flexShrink:0,
                        background:isMcq?'rgba(56,189,248,.12)':'rgba(251,191,36,.12)',color:isMcq?'#38bdf8':'#fbbf24'}},isMcq?'MCQ':'Calc'),
                      h('div',{style:{flex:1,minWidth:0}},
                        r.ex.topic&&h('div',{style:{fontSize:13,fontWeight:600,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}},r.ex.topic),
                        h('div',{style:{fontSize:11,color:'var(--text3)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}},r.ex.question)
                      ),
                      h('button',{className:'btn',style:{color:'var(--red)',flexShrink:0},onClick:function(e){e.stopPropagation();delEx(r.id);}},h(Ico,{path:I.trash,size:12}))
                    );
                  })
                );
              })()
            )
          )
    )
  );
}

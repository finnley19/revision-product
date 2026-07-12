import React from 'react';
import { isDue } from '../lib/srs.js';
import { renderBack } from './CardRow.js';
import { Ico, I } from './icons.js';
var h = React.createElement;
var useState = React.useState;

export function ReviewScreen(props) {
  // Snapshot the queue once — rating a card changes its due date, so filtering
  // props.cards on every render would shift the deck under the index.
  var sq = useState(function(){ return props.cards.filter(isDue); }); var queue = sq[0]; var setQueue = sq[1];
  var si = useState(0); var idx = si[0]; var setIdx = si[1];
  var sf = useState(false); var flipped = sf[0]; var setFlipped = sf[1];
  var sd = useState(false); var done = sd[0]; var setDone = sd[1];
  var srp = useState({}); var reported = srp[0]; var setReported = srp[1];
  if (!queue.length || done || idx >= queue.length) return h('div',{style:{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',height:'100%',gap:14,padding:24}},
    h('div',{style:{fontSize:40}},'🎉'),
    h('div',{style:{fontSize:18,fontWeight:600}},'All caught up!'),
    h('div',{style:{color:'var(--text2)',fontSize:13}},'No more due cards.'),
    h('button',{onClick:props.onExit,style:{marginTop:8,padding:'12px 28px',borderRadius:8,border:'1px solid var(--border)',background:'transparent',color:'var(--text)',fontSize:14}},'← Back')
  );
  var card = queue[idx];
  function rate(q) {
    props.onRate(card.id,q);
    var nq = q===0 ? queue.concat([card]) : queue; // "Again" → see it once more this session
    if (q===0) setQueue(nq);
    if (idx+1>=nq.length) setDone(true);
    else { setIdx(function(i){return i+1;}); setFlipped(false); }
  }
  var ratings = [['Again',0,'var(--red)','rgba(248,113,113,.12)'],['Hard',1,'var(--yellow)','rgba(251,191,36,.12)'],['Good',2,'var(--green)','rgba(74,222,128,.12)'],['Easy',3,'var(--accent2)','rgba(167,139,250,.12)']];
  return h('div',{className:'fade-up review-wrap'},
    h('div',{className:'review-top'},
      h('button',{onClick:props.onExit,style:{padding:'8px 16px',borderRadius:7,border:'1px solid var(--border)',background:'transparent',color:'var(--text2)',fontSize:12}},'← Exit'),
      h('div',{style:{display:'flex',alignItems:'center',gap:10}},
        h('button',{className:'btn',title:reported[card.id]?'Reported':'Report bad card',
          style:{padding:'6px 9px',color:reported[card.id]?'var(--red)':'var(--text3)'},
          onClick:function(){
            if(reported[card.id])return;
            if(props.onReport(card))setReported(function(p){var n=Object.assign({},p);n[card.id]=true;return n;});
          }},h(Ico,{path:I.flag,size:14})),
        h('span',{style:{fontFamily:'var(--mono)',fontSize:13,color:'var(--accent)',fontWeight:600}},(idx+1)+' / '+queue.length)
      )
    ),
    // Tapping anywhere in the card zone flips — no dead space around the card on a phone
    h('div',{className:'review-cardzone',onClick:function(){setFlipped(function(f){return !f;});}},
      h('div',{className:'flip-card'},
        h('div',{className:'flip-inner'+(flipped?' flipped':'')},
          h('div',{className:'flip-face flip-front'},
            h('div',{style:{fontSize:10,letterSpacing:2,color:'var(--accent)',fontFamily:'var(--mono)',marginBottom:14,textTransform:'uppercase'}},'Question'),
            h('div',{style:{fontSize:16,lineHeight:1.7,overflowY:'auto',minHeight:0}},card.front),
            !flipped && h('div',{style:{marginTop:20,fontSize:11,color:'var(--text3)'}},'Tap to reveal')
          ),
          h('div',{className:'flip-face flip-back'},
            h('div',{style:{fontSize:10,letterSpacing:2,color:'var(--accent2)',fontFamily:'var(--mono)',marginBottom:14,textTransform:'uppercase',flexShrink:0}},'Answer'),
            h('div',{className:'card-answer'},renderBack(card.back))
          )
        )
      )
    ),
    // Actions pinned to the bottom: big reveal button, then big rating targets
    h('div',{className:'review-actions'},
      flipped
        ? ratings.map(function(r){ return h('button',{key:r[1],className:'rate-btn',onClick:function(e){e.stopPropagation();rate(r[1]);},style:{background:r[3],color:r[2]}},r[0]); })
        : h('button',{className:'reveal-btn',onClick:function(){setFlipped(true);}},'Show answer')
    )
  );
}

import React from 'react';
import { Ico, I } from './icons.js';
var h = React.createElement;
var useState = React.useState;

var TYPE_COLORS = {
  'Fact':        {bg:'rgba(74,222,128,.12)',  color:'#4ade80'},
  'Concept':     {bg:'rgba(124,106,247,.12)', color:'#a78bfa'},
  'Application': {bg:'rgba(251,191,36,.12)',  color:'#fbbf24'},
  'Process':     {bg:'rgba(56,189,248,.12)',  color:'#38bdf8'},
  'Cloze':       {bg:'rgba(248,113,113,.12)', color:'#f87171'},
};

export function renderBack(text) {
  if (!text) return null;
  return text.split('\n').map(function(line, i) {
    return h('div', {key:i, style:{marginBottom: line==='' ? 4 : 2, lineHeight:1.6}}, line || h('br'));
  });
}

export function CardRow(props) {
  var card = props.card;
  var se = useState(false); var editing = se[0]; var setEditing = se[1];
  var sf = useState(card.front); var f = sf[0]; var setF = sf[1];
  var sb = useState(card.back); var b = sb[0]; var setB = sb[1];
  var due = card.due ? new Date(card.due).toLocaleDateString('en-GB') : 'Now';
  var typeStyle = TYPE_COLORS[card.type] || TYPE_COLORS['Fact'];
  var wrap = { background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:10, padding:'12px 14px', marginBottom:4 };
  if (editing) return h('div',{className:'fade-up',style:wrap},
    h('div',{style:{display:'flex',flexDirection:'column',gap:8}},
      h('input',{value:f,onChange:function(e){setF(e.target.value);},style:{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:6,padding:'6px 10px',color:'var(--text)',fontSize:13,outline:'none'}}),
      h('textarea',{value:b,onChange:function(e){setB(e.target.value);},rows:4,style:{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:6,padding:'6px 10px',color:'var(--text)',fontSize:13,resize:'vertical',outline:'none'}}),
      h('div',{style:{display:'flex',gap:6}},
        h('button',{onClick:function(){props.onUpdate({front:f,back:b});setEditing(false);},style:{padding:'4px 12px',borderRadius:6,border:'none',background:'var(--green)',color:'#000',fontSize:12,fontWeight:600}},'Save'),
        h('button',{onClick:function(){setEditing(false);},style:{padding:'4px 12px',borderRadius:6,border:'none',background:'var(--surface)',color:'var(--text2)',fontSize:12}},'Cancel')
      )
    )
  );
  return h('div',{className:'fade-up',style:wrap},
    h('div',{style:{display:'flex',gap:10,alignItems:'flex-start'}},
      h('div',{style:{flex:1}},
        h('div',{style:{display:'flex',alignItems:'center',gap:8,marginBottom:6}},
          card.type && h('span',{style:{fontSize:9,fontWeight:700,letterSpacing:1,textTransform:'uppercase',padding:'2px 7px',borderRadius:20,background:typeStyle.bg,color:typeStyle.color,fontFamily:'var(--mono)'}},card.type)
        ),
        h('div',{style:{fontWeight:600,fontSize:13,marginBottom:6}},card.front),
        h('div',{style:{color:'var(--text2)',fontSize:12,borderTop:'1px solid var(--border)',paddingTop:8,fontFamily:'var(--mono)',fontSize:11}},
          renderBack(card.back)
        ),
        h('div',{style:{color:'var(--text3)',fontSize:10,marginTop:8,fontFamily:'var(--mono)'}},'Next review: '+due)
      ),
      h('div',{style:{display:'flex',gap:4,flexShrink:0}},
        h('button',{className:'btn',onClick:function(){setEditing(true);}},h(Ico,{path:I.edit,size:12})),
        h('button',{className:'btn',onClick:props.onDelete,style:{color:'var(--red)'}},h(Ico,{path:I.trash,size:12}))
      )
    )
  );
}

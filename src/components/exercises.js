import React from 'react';
import { Ico, I } from './icons.js';
var h = React.createElement;
var useState = React.useState;

export function ExTable(props) {
  var t = props.table;
  if (!t || !t.headers) return null;
  // .xwrap lets wide tables scroll sideways on phones instead of breaking the layout
  return h('div',{className:'xwrap'},h('table',{className:'xtable'},
    h('thead',null,h('tr',null,t.headers.map(function(hd,i){return h('th',{key:i},String(hd));}))),
    h('tbody',null,(t.rows||[]).map(function(row,ri){
      return h('tr',{key:ri},(row||[]).map(function(cell,ci){
        var blank = cell === '' || cell === null || cell === undefined;
        if (props.editable && blank) {
          var k = ri+'_'+ci;
          return h('td',{key:ci},h('input',{className:'xcell',value:(props.values&&props.values[k])||'',placeholder:'…',
            onChange:function(e){props.onCell(k,e.target.value);}}));
        }
        return h('td',{key:ci},blank?'':String(cell));
      }));
    }))
  ));
}

export function ExerciseView(props) {
  var ex = props.rec.ex;
  var so = useState(null); var selOpt = so[0]; var setSelOpt = so[1];
  var sb = useState(false); var submitted = sb[0]; var setSubmitted = sb[1];
  var sv = useState({}); var vals = sv[0]; var setVals = sv[1];
  var sr = useState(false); var revealed = sr[0]; var setRevealed = sr[1];
  var srp = useState(false); var reported = srp[0]; var setReported = srp[1];
  var isMcq = ex.kind === 'mcq';
  var finished = submitted || revealed;
  var kids = [];

  kids.push(h('div',{key:'top',style:{display:'flex',alignItems:'center',gap:10}},
    h('button',{onClick:props.onBack,style:{padding:'5px 12px',borderRadius:7,border:'1px solid var(--border)',background:'transparent',color:'var(--text2)',fontSize:12}},'← Back'),
    h('span',{style:{fontSize:9,fontWeight:700,letterSpacing:1,textTransform:'uppercase',padding:'2px 8px',borderRadius:20,fontFamily:'var(--mono)',
      background:isMcq?'rgba(56,189,248,.12)':'rgba(251,191,36,.12)',color:isMcq?'#38bdf8':'#fbbf24'}},isMcq?'Multiple choice':'Calculation'),
    ex.topic&&h('span',{style:{fontFamily:'var(--mono)',fontSize:11,color:'var(--text3)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}},ex.topic),
    h('span',{style:{flex:1}}),
    h('button',{className:'btn',title:reported?'Reported':'Report bad exercise',
      style:{padding:'6px 9px',flexShrink:0,color:reported?'var(--red)':'var(--text3)'},
      onClick:function(){ if(!reported&&props.onReport())setReported(true); }},h(Ico,{path:I.flag,size:14}))
  ));
  kids.push(h('div',{key:'scen',style:{fontSize:13.5,lineHeight:1.8}},ex.scenario));
  ex.data&&kids.push(h(ExTable,{key:'data',table:ex.data}));
  kids.push(h('div',{key:'q',style:{fontWeight:600,fontSize:14,margin:'6px 0 2px'}},ex.question));

  if (isMcq) {
    kids.push(h('div',{key:'opts',style:{display:'flex',flexDirection:'column',gap:8}},
      ex.options.map(function(o,i){
        var st = {width:'100%',padding:'10px 14px',borderRadius:9,border:'1px solid var(--border)',background:'var(--surface2)',color:'var(--text)',textAlign:'left',fontSize:13,lineHeight:1.6,cursor:submitted?'default':'pointer'};
        if (!submitted && selOpt===i) { st.border='1px solid var(--accent)'; st.background='rgba(124,106,247,.12)'; }
        if (submitted) {
          if (i===ex.correct) { st.border='1px solid var(--green)'; st.background='rgba(74,222,128,.08)'; }
          else if (i===selOpt) { st.border='1px solid var(--red)'; st.background='rgba(248,113,113,.08)'; }
          else st.color='var(--text3)';
        }
        return h('div',{key:i},
          h('button',{disabled:submitted,onClick:function(){setSelOpt(i);},style:st},String.fromCharCode(65+i)+'. '+o.text),
          submitted&&o.feedback&&h('div',{className:'fade-up',style:{fontSize:12,padding:'4px 14px 0',lineHeight:1.6,color:i===ex.correct?'var(--green)':'var(--text2)'}},(i===ex.correct?'✓ ':'✗ ')+o.feedback)
        );
      })
    ));
    if (!submitted) kids.push(h('button',{key:'sub',disabled:selOpt===null,
      onClick:function(){setSubmitted(true);props.onStatus(selOpt===ex.correct?'correct':'incorrect');},
      style:{alignSelf:'flex-start',padding:'9px 22px',borderRadius:8,border:'none',background:selOpt===null?'var(--surface2)':'var(--accent)',color:selOpt===null?'var(--text3)':'#fff',fontWeight:600,fontSize:13,marginTop:4}},'Submit'));
  } else {
    ex.workings&&kids.push(
      h('div',{key:'wlab',style:{fontFamily:'var(--mono)',fontSize:10,letterSpacing:1.5,textTransform:'uppercase',color:'var(--accent2)',marginTop:6}},'Your workings'),
      h(ExTable,{key:'wk',table:ex.workings,editable:true,values:vals,onCell:function(k,v){setVals(function(p){var n=Object.assign({},p);n[k]=v;return n;});}})
    );
    if (!revealed) kids.push(h('button',{key:'rev',onClick:function(){setRevealed(true);},
      style:{alignSelf:'flex-start',padding:'9px 22px',borderRadius:8,border:'none',background:'var(--accent)',color:'#fff',fontWeight:600,fontSize:13,marginTop:4}},'Reveal worked solution'));
    else {
      kids.push(h('div',{key:'sol',className:'fade-up',style:{border:'1px solid rgba(74,222,128,.25)',background:'rgba(74,222,128,.04)',borderRadius:12,padding:'16px 18px'}},
        h('div',{style:{fontFamily:'var(--mono)',fontSize:10,letterSpacing:1.5,textTransform:'uppercase',color:'var(--green)',marginBottom:6}},'Worked solution'),
        ex.solutionTable&&h(ExTable,{table:ex.solutionTable}),
        ex.steps&&h('ol',{style:{paddingLeft:20,margin:'8px 0',fontSize:13,lineHeight:1.9}},ex.steps.map(function(s,i){return h('li',{key:i},String(s).replace(/^\d+[\.\)]\s*/,''));})),
        ex.answer&&h('div',{style:{marginTop:6,fontWeight:700,fontSize:14,color:'var(--green)'}},ex.answer)
      ));
      kids.push(h('div',{key:'mark',style:{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}},
        h('span',{style:{fontSize:12,color:'var(--text2)'}},'How did you do?'),
        h('button',{onClick:function(){props.onStatus('correct');},style:{padding:'8px 16px',borderRadius:8,border:'none',background:'rgba(74,222,128,.12)',color:'var(--green)',fontWeight:700,fontSize:13}},'✓ Got it right'),
        h('button',{onClick:function(){props.onStatus('incorrect');},style:{padding:'8px 16px',borderRadius:8,border:'none',background:'rgba(248,113,113,.12)',color:'var(--red)',fontWeight:700,fontSize:13}},'✗ Got it wrong')
      ));
    }
  }

  if (finished) kids.push(h('div',{key:'foot',style:{display:'flex',gap:10,marginTop:10,borderTop:'1px solid var(--border)',paddingTop:14,flexWrap:'wrap'}},
    h('button',{disabled:props.busy,onClick:props.onVariant,style:{padding:'9px 18px',borderRadius:8,border:'1px solid rgba(124,106,247,.4)',background:'rgba(124,106,247,.1)',color:props.busy?'var(--text3)':'var(--accent2)',fontWeight:600,fontSize:13}},props.busy?'Generating…':'↻ Another like this'),
    h('button',{onClick:props.onBack,style:{padding:'9px 18px',borderRadius:8,border:'1px solid var(--border)',background:'transparent',color:'var(--text2)',fontSize:13}},'Move on →')
  ));

  return h('div',{className:'fade-up',style:{display:'flex',flexDirection:'column',gap:12,maxWidth:780}},kids);
}

export function validEx(x) {
  if (!x || !x.question || !x.scenario) return false;
  if (x.kind === 'mcq') return Array.isArray(x.options) && x.options.length === 4 && typeof x.correct === 'number';
  return x.kind === 'calc' && !!x.answer;
}

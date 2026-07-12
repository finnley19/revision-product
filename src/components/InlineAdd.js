import React from 'react';
import { Ico, I } from './icons.js';
var h = React.createElement;
var useEffect = React.useEffect;
var useRef = React.useRef;

export function InlineAdd(props) {
  var ref = useRef(null);
  useEffect(function(){ ref.current && ref.current.focus(); },[]);
  return h('div',{style:{display:'flex',gap:4,padding:'4px 4px'}},
    h('input',{ref:ref,value:props.value,onChange:function(e){props.onChange(e.target.value);},placeholder:props.placeholder,
      onKeyDown:function(e){if(e.key==='Enter')props.onAdd();if(e.key==='Escape')props.onCancel();},
      style:{flex:1,padding:'5px 8px',borderRadius:6,border:'1px solid var(--border)',background:'var(--surface2)',color:'var(--text)',fontSize:12,outline:'none'}}),
    h('button',{onClick:props.onAdd,style:{padding:'4px 8px',borderRadius:5,border:'none',background:'var(--accent)',color:'#fff'}},h(Ico,{path:I.check,size:12})),
    h('button',{onClick:props.onCancel,style:{padding:'4px 8px',borderRadius:5,border:'none',background:'var(--surface2)',color:'var(--text3)'}},h(Ico,{path:I.x,size:12}))
  );
}

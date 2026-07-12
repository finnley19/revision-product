import React from 'react';
import { getApiKey, setApiKeyStored } from '../lib/storage.js';
var h = React.createElement;
var useState = React.useState;

export function ApiModal(props) {
  var sk = useState(getApiKey()); var k = sk[0]; var setK = sk[1];
  return h('div',{style:{position:'fixed',inset:0,background:'rgba(0,0,0,.8)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:100}},
    h('div',{style:{background:'var(--surface2)',border:'1px solid var(--border)',borderRadius:16,padding:32,maxWidth:460,width:'90%'}},
      h('div',{style:{fontFamily:'var(--mono)',fontSize:11,color:'var(--accent)',marginBottom:6,letterSpacing:2}},'SETUP'),
      h('h2',{style:{fontSize:18,fontWeight:600,marginBottom:10}},'Anthropic API Key'),
      h('p',{style:{color:'var(--text2)',fontSize:13,marginBottom:8,lineHeight:1.7}},
        'The hosted app doesn\'t need this — generation runs through the server. A browser key is only used when running the app locally in development.'),
      h('div',{style:{background:'rgba(124,106,247,.1)',border:'1px solid rgba(124,106,247,.3)',borderRadius:8,padding:'10px 14px',marginBottom:16,fontSize:12,color:'var(--accent2)',lineHeight:1.7}},
        '💡 Cost estimate: generating cards reads your full study material and makes one call per subtopic on Claude Sonnet. A complete topic typically costs a few pence — a whole exam\'s worth of material well under £5.'),
      h('p',{style:{color:'var(--text2)',fontSize:12,marginBottom:14,lineHeight:1.6}},
        'Get a key at platform.anthropic.com → API Keys. It\'s stored only in your browser.'),
      h('input',{type:'password',value:k,onChange:function(e){setK(e.target.value);},placeholder:'sk-ant-...',style:{width:'100%',padding:'10px 12px',borderRadius:8,border:'1px solid var(--border)',background:'var(--surface)',color:'var(--text)',fontSize:13,marginBottom:14,outline:'none'}}),
      h('div',{style:{display:'flex',gap:10}},
        h('button',{onClick:function(){setApiKeyStored(k);props.onSave(k);},style:{flex:1,padding:10,borderRadius:8,border:'none',background:'var(--accent)',color:'#fff',fontWeight:600,fontSize:13}},'Save & Continue'),
        h('button',{onClick:function(){props.onSave('');},style:{padding:'10px 16px',borderRadius:8,border:'1px solid var(--border)',background:'transparent',color:'var(--text2)',fontSize:13}},'Skip')
      )
    )
  );
}

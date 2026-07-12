import React from 'react';
import { supabase } from '../lib/supabase.js';
var h = React.createElement;
var useState = React.useState;

export function LoginScreen() {
  var se = useState(''); var email = se[0]; var setEmail = se[1];
  var st = useState('idle'); var state = st[0]; var setState = st[1]; // idle | sending | sent
  var sm = useState(''); var err = sm[0]; var setErr = sm[1];

  function send() {
    if (!email.trim() || state === 'sending') return;
    setErr('');
    setState('sending');
    supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin } })
      .then(function(r) {
        if (r.error) { setErr(r.error.message); setState('idle'); }
        else setState('sent');
      });
  }

  return h('div',{style:{display:'flex',alignItems:'center',justifyContent:'center',height:'100%',background:'var(--bg)'}},
    h('div',{className:'fade-up',style:{background:'var(--surface2)',border:'1px solid var(--border)',borderRadius:16,padding:36,maxWidth:400,width:'90%'}},
      h('div',{style:{fontFamily:'var(--mono)',fontSize:10,letterSpacing:2,color:'var(--accent)',textTransform:'uppercase',marginBottom:4}},'CIMA FLP'),
      h('h1',{style:{fontSize:20,fontWeight:600,marginBottom:10}},'Revision Hub'),
      state === 'sent'
        ? h('div',null,
            h('div',{style:{fontSize:28,marginBottom:10}},'📬'),
            h('p',{style:{color:'var(--text2)',fontSize:13,lineHeight:1.7}},
              'Check your inbox — a login link is on its way to ',
              h('b',{style:{color:'var(--text)'}},email.trim()),
              '. Opening it signs you in on this device.'),
            h('button',{onClick:function(){setState('idle');},style:{marginTop:14,padding:'7px 14px',borderRadius:7,border:'1px solid var(--border)',background:'transparent',color:'var(--text2)',fontSize:12}},'Use a different email')
          )
        : h('div',null,
            h('p',{style:{color:'var(--text2)',fontSize:13,marginBottom:16,lineHeight:1.7}},
              'Sign in with your email — no password, just a magic link. Your notes, cards and exercises sync to every device you sign in on.'),
            h('input',{type:'email',value:email,placeholder:'you@example.com',autoFocus:true,
              onChange:function(e){setEmail(e.target.value);},
              onKeyDown:function(e){if(e.key==='Enter')send();},
              style:{width:'100%',padding:'10px 12px',borderRadius:8,border:'1px solid var(--border)',background:'var(--surface)',color:'var(--text)',fontSize:13,marginBottom:12,outline:'none'}}),
            err&&h('div',{style:{color:'var(--red)',fontSize:12,marginBottom:10}},err),
            h('button',{onClick:send,disabled:state==='sending',
              style:{width:'100%',padding:10,borderRadius:8,border:'none',background:state==='sending'?'var(--surface)':'var(--accent)',color:state==='sending'?'var(--text3)':'#fff',fontWeight:600,fontSize:13}},
              state==='sending'?'Sending…':'Email me a login link')
          )
    )
  );
}

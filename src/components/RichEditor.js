import React from 'react';
import { Ico, I } from './icons.js';
var h = React.createElement;
var useEffect = React.useEffect;
var useRef = React.useRef;

// ── Rich Editor with fixed paste and light theme ──
export function RichEditor(props) {
  var ref = useRef(null);
  var imgRef = useRef(null);
  var initialised = useRef(false);

  useEffect(function() {
    if (ref.current && !initialised.current) {
      ref.current.innerHTML = props.html || '';
      initialised.current = true;
    }
  }, []);

  function exec(cmd, val) {
    ref.current && ref.current.focus();
    document.execCommand(cmd, false, val || null);
  }

  function insertImageFromDataUrl(dataUrl) {
    ref.current && ref.current.focus();
    // Use insertHTML as fallback if insertImage fails
    try {
      var success = document.execCommand('insertImage', false, dataUrl);
      if (!success) throw new Error('insertImage failed');
    } catch(e) {
      var img = '<img src="' + dataUrl + '" style="max-width:100%;border-radius:8px;margin:8px 0;" />';
      document.execCommand('insertHTML', false, img);
    }
  }

  function handlePaste(e) {
    var items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (item.kind === 'file' && item.type.indexOf('image') === 0) {
        e.preventDefault();
        e.stopPropagation();
        var blob = item.getAsFile();
        if (!blob) continue;
        var reader = new FileReader();
        reader.onload = (function(ev) {
          insertImageFromDataUrl(ev.target.result);
        });
        reader.readAsDataURL(blob);
        return;
      }
    }
  }

  function handleDrop(e) {
    var files = e.dataTransfer && e.dataTransfer.files;
    if (!files || !files.length) return;
    for (var i = 0; i < files.length; i++) {
      if (files[i].type.indexOf('image') === 0) {
        e.preventDefault();
        var reader = new FileReader();
        reader.onload = (function(ev) { insertImageFromDataUrl(ev.target.result); });
        reader.readAsDataURL(files[i]);
        return;
      }
    }
  }

  function handleImgUpload(e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(ev) { insertImageFromDataUrl(ev.target.result); };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function tbBtn(title, content, action) {
    return h('button', { key:title, title:title, onMouseDown:function(ev){ ev.preventDefault(); action(); } }, content);
  }

  return h('div', { className:'editor-wrap' },
    h('div', { className:'editor-toolbar' },
      tbBtn('Bold', h(Ico,{path:I.bold,size:13}), function(){exec('bold');}),
      tbBtn('Italic', h(Ico,{path:I.italic,size:13}), function(){exec('italic');}),
      tbBtn('Underline', h('span',{style:{textDecoration:'underline',fontSize:11,fontWeight:700}},'U'), function(){exec('underline');}),
      h('div',{className:'sep'}),
      tbBtn('Heading 1', h('span',{style:{fontWeight:800,fontSize:11}},'H1'), function(){exec('formatBlock','<h1>');}),
      tbBtn('Heading 2', h('span',{style:{fontWeight:700,fontSize:11}},'H2'), function(){exec('formatBlock','<h2>');}),
      h('div',{className:'sep'}),
      tbBtn('Bullet list', h(Ico,{path:I.list,size:13}), function(){exec('insertUnorderedList');}),
      tbBtn('Numbered list', h(Ico,{path:I.numlist,size:13}), function(){exec('insertOrderedList');}),
      h('div',{className:'sep'}),
      tbBtn('Insert image', h(Ico,{path:I.img,size:13}), function(){ imgRef.current && imgRef.current.click(); }),
      h('input',{ref:imgRef,type:'file',accept:'image/*',style:{display:'none'},onChange:handleImgUpload}),
      h('div',{style:{marginLeft:'auto',fontSize:10,color:'#9090b8',fontStyle:'italic'}}, 'Ctrl+V to paste images')
    ),
    h('div', {
      ref:ref,
      contentEditable:true,
      className:'editor',
      suppressContentEditableWarning:true,
      onPaste:handlePaste,
      onDrop:handleDrop,
      onBlur:function(){ props.onBlur(ref.current ? ref.current.innerHTML : ''); }
    })
  );
}

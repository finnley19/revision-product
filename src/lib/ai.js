export var MODEL = 'claude-sonnet-4-6';

export function htmlToText(html) {
  return (html || '')
    .replace(/<img[^>]*>/gi, '[image]')
    .replace(/<br[^>]*>/gi, '\n')
    .replace(/<\/(h1|h2|h3|p|div|li|ul|ol|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractText(json) {
  if (json.error) throw new Error(json.error.message);
  return ((json.content && json.content[0] && json.content[0].text) || '');
}

// Direct browser call — only used as a fallback in local dev (`npm run dev`),
// where the /api/generate serverless function isn't running.
function callClaudeDirect(key, system, user, maxTokens) {
  if (!key) return Promise.reject(new Error('Local dev fallback: no API key set — add one via ⚙ API Key.'));
  return fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type':'application/json', 'x-api-key':key, 'anthropic-version':'2023-06-01', 'anthropic-dangerous-direct-browser-access':'true' },
    body: JSON.stringify({ model:MODEL, max_tokens:maxTokens, system:system, messages:[{role:'user',content:user}] })
  }).then(function(res){ return res.json(); }).then(extractText);
}

// Hosted path: the Vercel serverless proxy holds the API key server-side.
export function callClaude(key, system, user, maxTokens) {
  return fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type':'application/json' },
    body: JSON.stringify({ model:MODEL, system:system, user:user, maxTokens:maxTokens })
  }).then(function(res){
    if (res.status === 404 || res.status === 405) return callClaudeDirect(key, system, user, maxTokens);
    return res.json().then(extractText);
  });
}

export function parseJsonArray(raw) {
  var cleaned = raw.replace(/```json|```/g, '').trim();
  var match = cleaned.match(/\[[\s\S]*\]/);
  if (!match) throw new Error('No JSON array found in response');
  return JSON.parse(match[0]);
}

// Mechanical fallback when subtopic mapping fails: cut at newlines, ~size chars
export function chunkText(text, size) {
  size = size || 6000;
  var chunks = [], i = 0, n = 1;
  while (i < text.length) {
    var end = Math.min(i + size, text.length);
    if (end < text.length) {
      var nl = text.lastIndexOf('\n', end);
      if (nl > i + size * 0.5) end = nl;
    }
    chunks.push({ name:'Part ' + n, text:text.slice(i, end).trim() });
    i = end; n++;
  }
  return chunks.filter(function(c){ return c.text.length > 0; });
}

// Slice the full text into contiguous segments using verbatim start markers
// returned by the mapping pass. A marker that can't be located just means its
// content stays inside the previous segment — coverage is never lost.
export function sliceBySubtopics(text, map) {
  var found = [];
  var searchFrom = 0;
  for (var i = 0; i < map.length; i++) {
    if (i === 0) { found.push({ name:map[0].name, start:0 }); continue; }
    var marker = (map[i].startMarker || '').trim();
    var pos = marker ? text.indexOf(marker, searchFrom) : -1;
    if (pos > 0) { found.push({ name:map[i].name, start:pos }); searchFrom = pos + 1; }
  }
  if (!found.length) return null;
  return found.map(function(s, i) {
    var end = i + 1 < found.length ? found[i + 1].start : text.length;
    return { name:s.name, text:text.slice(s.start, end).trim() };
  }).filter(function(s){ return s.text.length > 0; });
}

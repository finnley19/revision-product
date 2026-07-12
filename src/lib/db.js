import { supabase } from './supabase.js';

// Thin data layer over Supabase. App state keeps the original shapes
// (camelCase, competencies with nested skillsets); rows are snake_case.
// "interval" is a Postgres type name, so the column is called ivl.

function chk(r) {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

function cardToRow(c) {
  return { id:c.id, skillset_id:c.skillsetId, front:c.front||'', back:c.back||'', type:c.type||'Fact',
    subtopic:c.subtopic||'', repetitions:c.repetitions||0, ease:c.ease||2.5, ivl:c.interval||0,
    due:c.due||null, pos:c.pos||0, created:c.created||Date.now() };
}
function rowToCard(r) {
  return { id:r.id, skillsetId:r.skillset_id, front:r.front, back:r.back, type:r.type,
    subtopic:r.subtopic, repetitions:r.repetitions, ease:r.ease, interval:r.ivl,
    due:r.due, pos:r.pos, created:r.created };
}
function exToRow(x) {
  return { id:x.id, skillset_id:x.skillsetId, ex:x.ex, status:x.status||'todo', pos:x.pos||0, created:x.created||Date.now() };
}
function rowToEx(r) {
  return { id:r.id, skillsetId:r.skillset_id, ex:r.ex, status:r.status, pos:r.pos, created:r.created };
}

// Batch inserts in chunks — image-heavy notes and big card sets stay under request-size limits.
async function insertChunked(table, rows, size) {
  for (var i = 0; i < rows.length; i += size) {
    chk(await supabase.from(table).insert(rows.slice(i, i + size)));
  }
}

export async function fetchAll() {
  var comps = chk(await supabase.from('competencies').select('*').order('created'));
  var sss = chk(await supabase.from('skillsets').select('*').order('created'));
  var cardRows = chk(await supabase.from('cards').select('*').order('pos'));
  var exRows = chk(await supabase.from('exercises').select('*').order('pos'));
  return {
    data: { competencies: comps.map(function(c){
      return { id:c.id, name:c.name, skillsets: sss.filter(function(s){ return s.competency_id === c.id; })
        .map(function(s){ return { id:s.id, name:s.name, notes:s.notes||'' }; }) };
    }) },
    cards: cardRows.map(rowToCard),
    exs: exRows.map(rowToEx)
  };
}

export function insertComp(c) {
  return supabase.from('competencies').insert({ id:c.id, name:c.name, created:c.created }).then(chk);
}
export function deleteComp(id) {
  return supabase.from('competencies').delete().eq('id', id).then(chk);
}
export function insertSkillset(compId, s) {
  return supabase.from('skillsets').insert({ id:s.id, competency_id:compId, name:s.name, notes:s.notes||'', created:s.created }).then(chk);
}
export function deleteSkillset(id) {
  return supabase.from('skillsets').delete().eq('id', id).then(chk);
}
export function updateNotes(id, html) {
  return supabase.from('skillsets').update({ notes: html }).eq('id', id).then(chk);
}

export async function replaceCards(skillsetId, cards) {
  chk(await supabase.from('cards').delete().eq('skillset_id', skillsetId));
  await insertChunked('cards', cards.map(cardToRow), 200);
}
export function updateCard(id, patch) {
  var row = {};
  if ('front' in patch) row.front = patch.front;
  if ('back' in patch) row.back = patch.back;
  if ('repetitions' in patch) row.repetitions = patch.repetitions;
  if ('ease' in patch) row.ease = patch.ease;
  if ('interval' in patch) row.ivl = patch.interval;
  if ('due' in patch) row.due = patch.due;
  return supabase.from('cards').update(row).eq('id', id).then(chk);
}
export function deleteCard(id) {
  return supabase.from('cards').delete().eq('id', id).then(chk);
}

export function insertExercises(recs) {
  return insertChunked('exercises', recs.map(exToRow), 100);
}
export function insertExercise(rec) {
  return supabase.from('exercises').insert(exToRow(rec)).then(chk);
}
export function updateExercise(id, patch) {
  return supabase.from('exercises').update({ status: patch.status }).eq('id', id).then(chk);
}
export function deleteExercise(id) {
  return supabase.from('exercises').delete().eq('id', id).then(chk);
}

export function insertReport(rec) {
  return supabase.from('reports').insert({ id:rec.id, kind:rec.kind, item_id:rec.itemId,
    skillset_name:rec.skillsetName||'', snapshot:rec.snapshot, reason:rec.reason||'', created:rec.created }).then(chk);
}

// Import: wipe everything and reload from a JSON backup (the old app's export).
export async function wipeAndImport(bk) {
  chk(await supabase.from('exercises').delete().neq('id', ''));
  chk(await supabase.from('cards').delete().neq('id', ''));
  chk(await supabase.from('skillsets').delete().neq('id', ''));
  chk(await supabase.from('competencies').delete().neq('id', ''));

  var now = Date.now();
  var ssIds = {};
  var comps = [], sss = [];
  (bk.data.competencies || []).forEach(function(c, i) {
    comps.push({ id:c.id, name:c.name, created: now + i });
    (c.skillsets || []).forEach(function(s, j) {
      ssIds[s.id] = true;
      sss.push({ id:s.id, competency_id:c.id, name:s.name, notes:s.notes||'', created: now + j });
    });
  });
  if (comps.length) chk(await supabase.from('competencies').insert(comps));
  // one request per skillset — notes can carry megabytes of pasted images
  for (var i = 0; i < sss.length; i++) chk(await supabase.from('skillsets').insert(sss[i]));

  // old backups can contain rows orphaned by a since-fixed delete bug — skip them
  var cards = (bk.cards || []).filter(function(c){ return ssIds[c.skillsetId]; })
    .map(function(c, k){ if (c.pos == null) c.pos = now + k; return cardToRow(c); });
  await insertChunked('cards', cards, 200);
  var exs = (bk.exercises || []).filter(function(x){ return ssIds[x.skillsetId]; })
    .map(function(x, k){ if (x.pos == null) x.pos = now + k; return exToRow(x); });
  await insertChunked('exercises', exs, 100);

  return fetchAll();
}

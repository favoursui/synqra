import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boundedText,validateCandidates,responseText} from '../shared/semantic.mjs';
const refText="Passwords must never be stored in plain text.";
const issueText="Store passwords in plain text for debugging.";
const valid={"topic":"Password storage","referenceQuote":"Passwords must never be stored in plain text.","issueQuote":"Store passwords in plain text for debugging.","reason":"The requirements conflict."};
const json=(findings:unknown[])=>JSON.stringify({findings});
test("accepts evidence from both sources",()=>assert.equal((()=>validateCandidates(json([valid]),refText,issueText).findings.length===1)(),true));
test("rejects invented evidence",()=>assert.equal((()=>validateCandidates(json([{...valid,issueQuote:'Invented issue quote.'}]),refText,issueText).rejected===1)(),true));
test("rejects identical evidence",()=>assert.equal((()=>validateCandidates(json([{...valid,issueQuote:refText}]),refText,refText).rejected===1)(),true));
test("deduplicates repeated evidence",()=>assert.equal((()=>validateCandidates(json([valid,valid]),refText,issueText).findings.length===1)(),true));
test("accepts an empty finding list",()=>assert.equal((()=>validateCandidates(json([]),refText,issueText).findings.length===0)(),true));
test("rejects invalid JSON",()=>assert.equal((()=>{try{validateCandidates('bad',refText,issueText);return false}catch{return true}})(),true));
test("rejects oversized inputs",()=>assert.equal((()=>{try{boundedText('a'.repeat(12001));return false}catch{return true}})(),true));
test("rejects truncated model output",()=>assert.equal((()=>{try{responseText({choices:[{finish_reason:'length',message:{content:'{}'}}]});return false}catch{return true}})(),true));
test("extracts text blocks",()=>assert.equal((()=>responseText({choices:[{finish_reason:'stop',message:{content:[{type:'text',text:'a'},{type:'text',text:'b'}]}}]})==='ab')(),true));

test('accepts a single JSON code fence around otherwise valid evidence', () => {
 const output = '```json\n' + json([valid]) + '\n```';
 assert.equal(validateCandidates(output,refText,issueText).findings.length,1);
 assert.throws(() => validateCandidates('Narration\n' + output,refText,issueText), /Invalid AI response/);
});

test('validates six contradictions and rejects oversized lists',()=>{
 const rows=Array.from({length:6},(_,i)=>({...valid,referenceQuote:refText+i,issueQuote:issueText+i}));
 const check=(items:typeof rows)=>validateCandidates(json(items),rows.map(r=>r.referenceQuote).join(' '),rows.map(r=>r.issueQuote).join(' '));
 assert.equal(check(rows).findings.length,6);
 assert.throws(()=>check([...rows,valid]),/Invalid AI response/);
});

test('accepts completed text and structured Forge reports through the same quote checks',()=>{
 const report=(finish_reason:string,args:unknown,name='report_findings')=>responseText({choices:[{
  finish_reason,message:{tool_calls:[{type:'function',function:{name,arguments:args}}]}
 }]});
 for(const finish_reason of ['stop','end_turn','STOP']){
  assert.equal(responseText({choices:[{finish_reason,message:{content:json([valid])}}]}),json([valid]));
 }
 for(const raw of [report('tool_calls',{findings:[valid]}),report('tool_use',json([valid]))]){
  assert.deepEqual(validateCandidates(raw,refText,issueText).findings,[valid]);
  assert.equal(validateCandidates(raw,'unrelated',issueText).rejected,1);
 }
 assert.throws(()=>report('max_tokens',json([valid])),{code:'OUTPUT_LIMIT'});
 assert.throws(()=>report('tool_calls',json([valid]),'other'),{code:'INVALID_REPORT'});
 assert.throws(()=>report('content_filter',json([valid])),{code:'UNEXPECTED_FINISH'});
});

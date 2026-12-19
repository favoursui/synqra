import {invoke} from './invoke';
import React,{useState} from 'react';
import {Sparkles, ChevronDown, LoaderCircle, ArrowRight} from 'lucide-react';
import type {ScanResult} from '../../shared/workflow';
type Candidate={topic:string;referenceQuote:string;issueQuote:string;reason:string};
type Analysis={issueId:string;findings:Candidate[];rejected:number};
function Quote({text,other}:{text:string;other:string}){
 // Highlight words absent from the other quote while retaining exact punctuation and spacing.
 const words=new Set<string>(other.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]);
 return <>{text.split(/([\p{L}\p{N}]+)/gu).map((word,i)=>
  i%2 && !words.has(word.toLowerCase())?<mark key={i}>{word}</mark>:word)}</>;
}

function Findings({items,pageId,issueId}:{items:Candidate[];pageId:string;issueId:string}){
 return <div className="ai-list">{items.map((f,i)=>
  <details className="ai-card" key={JSON.stringify([f.referenceQuote,f.issueQuote])} open={i===0}>
   <summary><span className="ai-number">{String(i+1).padStart(2,'0')}</span>{f.topic}<ChevronDown size={18}/></summary>
   <div className="ai-body">
    <p>{f.reason}</p>
    <div className="quote-grid">
     <div className="evidence"><span>CONFLUENCE · {pageId}</span><p><Quote text={f.referenceQuote} other={f.issueQuote}/></p></div>
     <div className="evidence mismatch"><span>JIRA · {issueId}</span><p><Quote text={f.issueQuote} other={f.referenceQuote}/></p></div>
    </div>
   </div>
  </details>)}</div>;
}

type Props={scan:ScanResult;live:boolean;busy:boolean;nav:string;onAssistant:()=>void};
export function SemanticPanel({scan,live,busy,nav,onAssistant}:Props){
 const [key,setKey]=useState(scan.issues[0]?.id??'');
 const [confirmed,setConfirmed]=useState(false),[loading,setLoading]=useState(false);
 const [reports,setReports]=useState<Record<string,Analysis>>({});
 const [error,setError]=useState('');
 const analysis=reports[key];
 React.useEffect(()=>{if(nav!=='Assistant'){setConfirmed(false);setError('');}},[nav]);
 async function analyze(){
  if(!live||!confirmed||!key||loading||busy)return;
  setLoading(true);setError('');setConfirmed(false);
  try{

   const response=await invoke<Analysis | {error:string}>('analyzeIssue',{pageId:scan.spec.id,issueKey:key,confirmed:true});
   if ('error' in response) {
    setError(response.error);
   } else if ("findings" in response && response.issueId===key) {
    setReports(old=>({...old,[key]:response}));
   } else {setError("Unexpected analysis response. Try again.");}
  }catch{setError('AI analysis could not be completed. Try again or use the rule-based findings.');}
  finally{setLoading(false);}
 }
 if(nav==='Overview' && live){
  const extras=Object.values(reports).map(report=>({
   ...report,findings:report.findings.filter(f=>!scan.findings.some(rule=>
    rule.issueId===report.issueId && rule.evidence[0]===f.referenceQuote && rule.evidence[1]===f.issueQuote))
  }));
  const count=extras.reduce((sum,r)=>sum+r.findings.length,0);
  return scan.issues.length?<section className="panel ai-overview">
   <div className="panelhead"><div><h2><Sparkles size={18}/> {extras.length?'Additional AI findings':'AI conflict analysis'}</h2>
    <p>{loading?'Analyzing '+key+'…':extras.length?
     count+' additional findings across '+extras.length+' of '+scan.issues.length+' issues. Exact rule matches are excluded.':
     'Check for contradictions in written requirements, including permissions and exceptions.'}</p></div>
    <button className="secondary" onClick={onAssistant}>{extras.length?'View analysis':'Open Assistant'} <ArrowRight size={16}/></button>
   </div>
   {extras.filter(r=>r.findings.length).map(r=><div key={r.issueId}><h3>{r.issueId}</h3>
    <Findings pageId={scan.spec.id} issueId={r.issueId} items={r.findings}/></div>)}
  </section>:null;
 }
 if(nav!=='Assistant')return null;
 return <section className="panel semantic-panel ai-analysis">
  <div className="panelhead"><div><h2><Sparkles size={17}/> AI conflict analysis</h2><p>Compare written requirements against {scan.spec.title}. Review each suggestion before acting.</p></div><span className="pill">Preview</span></div>
  {!live?<p className="scanmeta">Available in the installed Forge app. No AI requests are made in demo mode.</p>:!scan.issues.length?<p className="scanmeta">Scan a readable Jira issue first.</p>:<>
  <label className="semantic-select">Jira issue to analyze<select value={key} disabled={loading||busy} onChange={e=>{setKey(e.target.value);setConfirmed(false);setError('')}}>{scan.issues.map(i=><option key={i.id} value={i.id}>{i.id}: {i.title}</option>)}</select></label>
  <label className="check"><input type="checkbox" checked={confirmed} disabled={loading||busy} onChange={e=>setConfirmed(e.target.checked)}/><span>Send the current reference and selected issue text to Atlassian-hosted AI for analysis. Usage charges may apply.</span></label>
  <button className="primary" disabled={!confirmed||loading||busy||!key} onClick={()=>void analyze()}>{loading?<><LoaderCircle className="ai-spin" size={17}/>Analyzing…</>:<><Sparkles size={17}/>{analysis?'Analyze again':'Analyze requirements'}</>}</button>
  {error&&<p role="alert" className="error">{error}</p>}
  {loading&&<p role="status" className="scanmeta">Comparing both sources and checking quotes…</p>}
  {analysis&&<div className="semantic-results">
   <h3 role="status">{analysis.findings.length} potential AI {analysis.findings.length===1?'finding':'findings'} · {analysis.issueId}</h3>
   {(loading||error)&&<p>Showing the last successful analysis for this scan.</p>}
   {analysis.rejected>0&&<p>Some suggestions were excluded because their quotes could not be verified.</p>}
   {!analysis.findings.length?<p>No validated AI findings returned. This does not establish alignment.</p>:<>
    <p>Quotes match the sources. Highlights show words unique to each side. No Jira changes were made.</p>
    <Findings key={key} items={analysis.findings} pageId={scan.spec.id} issueId={analysis.issueId}/>
   </>}
  </div>}
  </>}
 </section>;
}

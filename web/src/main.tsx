import {invoke} from './invoke';
import React,{useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Activity,ArrowRight,CheckCircle2,FileText,GitCompareArrows,Globe,ExternalLink,LayoutDashboard,Network,ScanLine,ShieldAlert,MessageSquare,History,Bookmark,Bot,Sun,Moon} from 'lucide-react';
import {sampleSpec,sampleIssue} from '../../shared/engine';
import {assemble,parseIssueKeys,reviewText,type ScanResult,type Finding} from '../../shared/workflow';
import type {HistoryEntry} from '../../shared/history';
import {discoverIssueLinks,type DiscoveryResult} from '../../shared/discovery';
import {SemanticPanel} from './SemanticPanel';
import {RovoPanel} from './RovoPanel';
import {TrackedPanel} from './TrackedPanel';
import {ContextGraph} from './ContextGraph';
import {resolveTheme,pageMeta} from '../../shared/presentation.mjs';
import {parseConfluencePage,workspaceHost,scanError} from './scan-input';
import './style.css';
const demoIssues=[sampleIssue,{...sampleIssue,id:'CAD-103',title:'Build trading validation',text:'Maximum slippage: 0.5%\nAPI version: v1\nRelease date: 2026-12-10'},{...sampleIssue,id:'CAD-104',title:'Configure session settings',text:'Session timeout: 1800 seconds'}];
const demo=()=>assemble(sampleSpec,demoIssues);
type Review={findingId:string;status:'review requested'|'dismissed';time:string;note:string};
async function currentSite(){
 if(window.parent===window)return '';
 try{
  const {view}=await import('@forge/bridge');
  return (await view.getContext()).siteUrl??'';
 }catch{return '';}
}
function App(){
 const [theme,setTheme]=useState<'light'|'dark'>(()=>{let saved=null;try{saved=localStorage.getItem('synqra.theme');}catch{}return resolveTheme(saved,typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)').matches:true);});
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('synqra.theme',theme);}catch{}},[theme]);
 const [mode,setMode]=useState<'demo'|'live'>('demo'),[page,setPage]=useState('10001'),[keys,setKeys]=useState('CAD-102, CAD-103, CAD-104');
 const [result,setResult]=useState<ScanResult|null>(demo),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [nav,setNav]=useState('Overview'),[filter,setFilter]=useState('all'),[reviews,setReviews]=useState<Review[]>([]),[confirm,setConfirm]=useState(false),[notice,setNotice]=useState('');
 const [history,setHistory]=useState<HistoryEntry[]>([]),[historyState,setHistoryState]=useState<'idle'|'loading'|'ready'|'error'>('idle');
 async function loadHistory(){setHistoryState('loading');try{if(window.parent===window)throw Error('Install Synqra in Jira.');setHistory(await invoke<HistoryEntry[]>('listHistory'));setHistoryState('ready');}catch{setHistoryState('error');}}
 const [discoveryNote,setDiscoveryNote]=useState('');
 const [siteUrl,setSiteUrl]=useState('');
 const host=workspaceHost(siteUrl);
 useEffect(()=>{
  if(mode!=='live')return;
  let active=true;
  void currentSite().then(url=>{if(active)setSiteUrl(url)});
  return ()=>{active=false};
 },[mode]);
 async function livePageId(){
  if(window.parent===window)throw Error('Open Synqra from Jira Apps to scan live data.');
  if(/^\d{1,24}$/.test(page.trim()))return parseConfluencePage(page);
  const site=siteUrl||await currentSite();
  if(site)setSiteUrl(site);
  return parseConfluencePage(page,site);
 }
 async function discover(){
  setBusy(true);setError('');setDiscoveryNote('');
  try{
   let found:DiscoveryResult;
   if(mode==='demo'){found=discoverIssueLinks({type:'doc',content:demoIssues.map(i=>({type:'inlineCard',attrs:{url:'/browse/'+i.id}}))},['https://demo.atlassian.net']);}
   else {
    const pageId=await livePageId();

    found=await invoke<DiscoveryResult>('discoverIssues',{pageId});
   }
   if(found.keys.length)setKeys(found.keys.join(', '));
   setDiscoveryNote(found.keys.length?`Found ${found.keys.length} linked issues. Review the issue keys before scanning.${found.limited?' Some links may have been omitted.':''}`:'No supported Jira links found. Enter issue keys manually.');
  }catch(e){setError(scanError(e,'Link discovery failed.'));}finally{setBusy(false);}
 }
 const findings=result?.findings??[], status=(id:string)=>reviews.find(r=>r.findingId===id)?.status??'open';
 const visible=findings.filter(f=>filter==='all'||(filter==='open'?status(f.id)==='open':f.severity===filter));
 const focus=visible.find(f=>f.id===selected)??visible[0];
 const changeMode=(m:'demo'|'live')=>{if(m===mode)return;setMode(m);setPage(m==='demo'?'10001':'');setKeys(m==='demo'?'CAD-102, CAD-103, CAD-104':'');setDiscoveryNote('');setHistory([]);setHistoryState('idle');if(m==='live'&&nav==='Activity')void loadHistory();setResult(m==='demo'?demo():null);setSelected('');setError('');setNotice('');setConfirm(false);setReviews([]);};
 const resetReview=()=>{setConfirm(false);setNotice('');setError('');};
 async function scan(){
  setBusy(true);
  resetReview();
  try {
   const selectedKeys=parseIssueKeys(keys);
   let scanResult: ScanResult;
   if(mode==='demo'){
    const selectedIssues=demoIssues.filter(issue=>selectedKeys.includes(issue.id));
    const unavailable=selectedKeys.filter(key=>!demoIssues.some(issue=>issue.id===key));
    scanResult=assemble(sampleSpec,selectedIssues,unavailable.map(issueId=>({issueId,message:'Issue not in demo workspace.'})));
   } else {
    const pageId=await livePageId();

    scanResult=await invoke<ScanResult>('scanWorkspace',{issueKeys:keys,pageId});
   }
   setResult(scanResult);
   setSelected('');
   setReviews([]);
   if(scanResult.historySaved===false)setNotice('Scan completed, but history could not be saved.');
   if(nav==='Activity'&&mode==='live')await loadHistory();
  } catch(error){
   const message=scanError(error,'Scan failed.');
   setError(result?message+' The previous scan is still displayed.':message);
  } finally {
   setBusy(false);
  }
 }
 async function request(f:Finding){if(!result||!confirm||busy||status(f.id)!=='open')return;setBusy(true);setError('');setNotice('');try{let note='Simulated review; no Jira data changed.';if(mode==='live'){const receipt=await invoke<{commentId:string;issueId:string;historySaved?:boolean}>('requestReview',{pageId:result.spec.id,issueKey:f.issueId,finding:f,confirmed:true});note=`Jira comment ${receipt.commentId} created on ${receipt.issueId}.`;if(receipt.historySaved===false)note+=' Personal history could not be saved.';}setReviews(old=>[{findingId:f.id,status:'review requested',time:new Date().toISOString(),note},...old]);setNotice(note);setConfirm(false);}catch(e){setError(e instanceof Error?e.message:'Review request not confirmed. Check Jira before retrying. Duplicate protection may delay another request.');}finally{setBusy(false);}}
 const dismiss=(f:Finding)=>{setReviews(old=>[{findingId:f.id,status:'dismissed',time:new Date().toISOString(),note:'Dismissed for this scan only.'},...old]);setConfirm(false);setNotice('Dismissed for this scan only; source data unchanged.');};
 async function openSource(path:string){try{const {router}=await import('@forge/bridge');await router.open(path);}catch(e){setError(e instanceof Error?e.message:'Unable to open source.');}}
 return <div className="shell"><aside className="sidebar"><div className="brand"><span className="logo"><GitCompareArrows size={22}/></span>synqra<span className="dot">.</span></div><div className="workspace">WORKSPACE</div><nav aria-label="Workspace navigation">{[['Overview',LayoutDashboard],['Conflicts',ShieldAlert],['Context',Network],['Saved',Bookmark],['Assistant',Bot],['Activity',History]].map(([label,Icon])=>{const I=Icon as typeof Activity;return <button key={String(label)} className={'nav '+(nav===label?'active':'')} aria-current={nav===label?'page':undefined} disabled={busy} onClick={()=>{setNav(String(label));resetReview();if(label==='Activity'&&mode==='live'&&historyState!=='loading')void loadHistory()}}><I size={18}/>{String(label)}</button>})}</nav><div className="asidefoot"><button className="nav theme-toggle" onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>} {theme==='dark'?'Light theme':'Dark theme'}</button><span>Synqra v0.12</span></div></aside><main><header><div className="crumb">Workspace <span>/</span> {nav}</div><div className="header-actions"><span className={'pill mode-pill '+mode}>{mode==='demo'?'Demo data':'Live workspace'}</span><div className="switch" aria-label="Workspace mode"><button aria-pressed={mode==='demo'} disabled={busy||historyState==='loading'} className={mode==='demo'?'chosen':''} onClick={()=>changeMode('demo')}>Demo</button><button aria-pressed={mode==='live'} disabled={busy||historyState==='loading'} className={mode==='live'?'chosen':''} onClick={()=>changeMode('live')}>Live</button></div></div></header><div className="heading"><div><h1>{pageMeta(nav).title}</h1><p>{pageMeta(nav).description}</p></div></div>
 {['Overview','Conflicts','Context'].includes(nav)&&<section className="panel scan" aria-busy={busy}>
  <div className="panelhead"><div>
   <h2>Compare requirements</h2>
   <p>{mode==='demo'
    ?'Explore the sample scan below, or switch to Live to compare your own work.'
    :'Enter a Confluence page, then find its linked Jira issues or enter up to eight issue keys.'}</p>
  </div></div>
  {mode==='live'&&<div className="scan-site">
   <Globe size={16} aria-hidden="true"/>
   <span>Current workspace</span>
   {host?<a href={new URL('/',siteUrl).href} target="_blank" rel="noopener noreferrer"
    aria-label={`Open ${host} in a new tab`}
    onClick={event=>{
     if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
     event.preventDefault();
     void openSource('/');
    }}>{host}<ExternalLink size={13} aria-hidden="true"/></a>
    :<span>Use pages and issues from this Jira site</span>}
  </div>}
  <form onSubmit={event=>{event.preventDefault();void scan();}}>
   <label>{mode==='demo'?'Confluence page ID':'Confluence page URL or ID'}
    <input required disabled={mode==='demo'||busy} value={page} placeholder="Paste a page URL or enter its ID" onChange={event=>{
     setPage(event.target.value);
     setDiscoveryNote('');
    }}/>
   </label>
   <label className="wide">Jira issue keys
    <input required disabled={busy} value={keys} placeholder="PROJ-101, PROJ-102" onChange={event=>{
     setKeys(event.target.value);
     setDiscoveryNote('');
    }}/>
   </label>
   <button type="button" className="secondary" disabled={busy||!page.trim()} onClick={()=>void discover()}><Network size={16}/>Find linked issues</button>
   <button className="primary" disabled={busy}><ScanLine size={18}/>Run scan</button>
  </form>
  {busy&&<p className="notice" role="status">Working…</p>}
  {discoveryNote&&<p role="status" className="notice">{discoveryNote}</p>}
  {result&&<div className="scan-summary">
   <p><span>Last successful scan · </span><strong>{result.spec.title}</strong> <span>Confluence · {result.spec.id}</span></p>
   <p>{result.issues.length} {result.issues.length===1?'issue':'issues'} read · {result.failures.length} unavailable · {new Date(result.scannedAt).toLocaleString()}</p>
  </div>}
  {result?.failures.map(f=><p className="error" key={f.issueId}>{f.issueId}: {f.message}</p>)}
 </section>}{error&&<p role="alert" className="error app-message">{error}</p>}{notice&&<p role="status" className="notice app-message">{notice}</p>}
 {nav==='Overview'&&<div className="stats">{[['Resources compared',result?String(result.issues.length+1):'N/A',FileText],['Open rule findings',result?String(findings.filter(f=>status(f.id)==='open').length):'N/A',ShieldAlert],['Review requests',result?String(reviews.filter(r=>r.status==='review requested').length):'N/A',MessageSquare]].map(([label,value,Icon])=>{const I=Icon as typeof Activity;return <div className="panel metric" key={String(label)}><div>{String(label)}<I size={18}/></div><strong>{String(value)}</strong></div>})}</div>}
 {result&&<SemanticPanel key={'analysis:'+mode+result.scannedAt} scan={result} live={mode==='live'} busy={busy} nav={nav} onAssistant={()=>setNav('Assistant')}/>}
 {nav==='Activity'?<section className="panel context"><h2>Current scan activity</h2><p>Review decisions in this session only. Live review comments remain in Jira.</p>{result&&<div className="event"><ScanLine size={18}/><div><strong>Scan completed</strong><p>{result.issues.length} issues compared / {findings.length} findings / {new Date(result.scannedAt).toLocaleTimeString()}</p></div></div>}{reviews.map(r=><div className="event" key={r.findingId}><MessageSquare size={18}/><div><strong>{findings.find(f=>f.id===r.findingId)?.field??r.findingId} / {r.status}</strong><p>{r.note} / {new Date(r.time).toLocaleTimeString()}</p></div></div>)}{!reviews.length&&<div className="empty">No review actions in this session.</div>}{mode==='live'&&<div className="saved-history"><div className="panelhead"><div><h2>Personal history</h2><p>Up to 20 recent events from the past 30 days. Only summary counts are stored.</p></div><button className="secondary" disabled={historyState==='loading'||busy} onClick={()=>void loadHistory()}>Refresh</button></div>{historyState==='loading'?<p role="status">Loading history...</p>:historyState==='error'?<p className="error" role="alert">Unable to load history. Try refreshing.</p>:historyState==='ready'?(history.length?history.map(e=><div className="event" key={e.id}><History size={18}/><div><strong>{e.kind==='scan'?'Scan completed':'Review requested'}</strong><p>{new Date(e.at).toLocaleString()}</p>{e.kind==='scan'&&<p>{e.issues} issues read, {e.unavailable} unavailable, {e.high} high and {e.medium} medium findings.</p>}</div></div>):<p className="empty">No saved activity yet.</p>):null}</div>}</section>:nav==='Context'?(result?<ContextGraph key={mode+result.scannedAt} scan={result} live={mode==='live'} busy={busy} onOpen={path=>void openSource(path)} onReview={id=>{setFilter('all');setSelected(id);setNav('Conflicts');resetReview();}}/>:<section className="panel context"><h2>Context map</h2><p>Run a scan first to explore connected resources.</p></section>):nav==='Saved'||nav==='Assistant'?null:<div className="results"><section className="panel"><div className="panelhead"><div><h2>Detected conflicts</h2><p>Rule-based checks on structured fields.</p></div><select disabled={busy} aria-label="Filter conflicts" value={filter} onChange={e=>{setFilter(e.target.value);resetReview()}}><option value="all">All</option><option value="open">Open</option><option value="high">High</option><option value="medium">Medium</option></select></div>{result?visible.length?visible.map(f=><button key={f.id} className={'finding '+(focus?.id===f.id?'selected':'')} disabled={busy} onClick={()=>{setSelected(f.id);resetReview()}}><span><span className={'severity '+f.severity}>{f.severity} / {f.issueId}</span><strong>{f.field}</strong><small>{f.expected} → {f.actual} / {status(f.id)}</small></span><ArrowRight size={17}/></button>):<div className="empty"><CheckCircle2/>{result.issues.length===0?'No Jira issues could be read. Check the unavailable issues above.':findings.length?'No findings match this filter.':'No conflicts detected in the supported fields.'}</div>:<div className="empty">Run a scan to see findings.</div>}</section>
 <section className="panel"><h2>Evidence review</h2>{focus&&result?<><p>{focus.issueTitle} / {status(focus.id)}</p><div className="evidence"><span>CONFLUENCE / {result.spec.id}</span><strong>{focus.expected}</strong><p>{focus.evidence[0]}</p>{mode==='live'&&<button className="secondary" onClick={()=>void openSource(`/wiki/pages/viewpage.action?pageId=${result.spec.id}`)}>Open reference</button>}</div><div className="evidence mismatch"><span>JIRA / {focus.issueId}</span><strong>{focus.actual}</strong><p>{focus.evidence[1]}</p>{mode==='live'&&<button className="secondary" onClick={()=>void openSource(`/browse/${focus.issueId}`)}>Open issue</button>}</div><div className="recommend"><strong>Request a review</strong><p>Ask the issue owner to verify the approved requirement. Synqra will not edit the description.</p><details><summary>Preview review comment</summary><pre>{reviewText(result.spec,focus)}</pre></details>{status(focus.id)==='open'&&<><label className="check"><input type="checkbox" checked={confirm} disabled={busy} onChange={e=>setConfirm(e.target.checked)}/><span>I confirm this reference is appropriate to share with everyone who can view the Jira issue. {mode==='demo'?'This action is simulated.':'The comment will include Confluence evidence.'}</span></label><div className="actions"><button className="primary" disabled={busy||!confirm} onClick={()=>void request(focus)}><MessageSquare size={16}/>Request review</button><button className="secondary" disabled={busy} onClick={()=>dismiss(focus)}>Dismiss for now</button></div></>}</div></>:<p>Select a detected mismatch to inspect its evidence.</p>}</section></div>}
 {result&&nav==='Assistant'&&<RovoPanel key={'rovo:'+mode+result.scannedAt} scan={result} live={mode==='live'} busy={busy}/>}
 {nav==='Saved'&&<TrackedPanel key={mode} scan={result} live={mode==='live'} busy={busy}/>}
 {nav==='Assistant'&&!result&&<section className="panel"><h2>Select a scan first</h2><p>Run a scan to choose the sources for AI analysis and Rovo.</p><button className="primary" onClick={()=>setNav('Overview')}>Go to overview</button></section>}
 {nav==='Overview'&&<section className="panel shortcuts"><h2>Continue investigating</h2><div className="shortcut-grid">{[['Context',Network,'Explore related issues'],['Saved',Bookmark,'Track findings and updates'],['Assistant',Bot,'Investigate with AI']].map(([label,Icon,desc])=>{const I=Icon as typeof Activity;return <button key={String(label)} className="shortcut" onClick={()=>{setNav(String(label));resetReview();}}><I size={20}/><span><strong>{String(label)}</strong><small>{String(desc)}</small></span><ArrowRight size={16}/></button>})}</div></section>}
 <footer>Rule-based findings and optional AI analysis / Review requests do not resolve underlying conflicts / {mode==='demo'?'Fictional sample data':'Live data, current user permissions'}</footer></main></div>;
}
createRoot(document.getElementById('root')!).render(<App/>);

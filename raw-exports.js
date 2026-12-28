// Flat exports contain one row per audit for analysis in Excel or Sheets.
function rawAuditExportData(shortHeaders=false){
  const baseHeaders=['Audit ID','Audit Key','Counsellor','Team Lead','Recorded Team Lead','Counsellor Status','Auditor Name','Audit Date','Date of Call',
    'Call Reference','Call Scenario','Final Score (%)','Maximum Possible Score','Raw Score',
    'Final Score','ZTP Breach','Voice of Customer','Areas of Improvement','Source File','Created At','Created By'];
  const questionHeaders=checklist.flatMap((q,i)=>{
    const id='Q'+String(i+1).padStart(2,'0');
    return [shortHeaders?id+' Response':id+' Response - '+q.section+' - '+q.prompt,
      id+' Weight',id+' Type',id+' Score'];
  });
  const ztpHeaders=ZTP_CHECKS.map((q,i)=>{
    const id='ZTP '+String(i+1).padStart(2,'0');
    return shortHeaders?id:id+' - '+q;
  });
  const rows=records.map(r=>{
    const s=qmfReport(r), d=s.d;
    const status=directory.find(p=>normalizeName(p.counsellor)===normalizeName(r.counselor))?.status||'';
    return [r.id??'',d.audit_key||'',r.counselor,r.lead,d.team_lead||'',status,d.auditor_name||'',isoLocal(r.date),d.date_of_call||'',
      r.reference==='—'?'':r.reference,r.scenario==='—'?'':r.scenario,r.score,s.max,s.raw??'',
      s.final,s.breach,d.voice_of_customer||'',d.areas_of_improvement||'',d.source_file||'',d.created_at||'',d.created_by||'',
      ...checklist.flatMap((q,i)=>[s.answers[i]||'',q.weight,q.type,s.scored[i]??'']),
      ...ZTP_CHECKS.map((_,i)=>s.checks[i]||'')];
  });
  return {headers:[...baseHeaders,...questionHeaders,...ztpHeaders],rows};
}
function rawParameterGuide(){
  return [
    ['Parameter ID','Section','Parameter','Weight','Type'],
    ...checklist.map((q,i)=>['Q'+String(i+1).padStart(2,'0'),q.section,q.prompt,q.weight,q.type]),
    ...ZTP_CHECKS.map((q,i)=>['ZTP '+String(i+1).padStart(2,'0'),'Zero-tolerance checks',q,'','ZTP'])
  ];
}
function downloadRawAudits(format){
  if(!user){toast('Sign in before downloading audits.');return}
  if(loading||!byId('syncstatus').textContent.startsWith('Shared database')){
    toast('Wait for the dashboard to finish syncing before exporting.');return;
  }
  if(!records.length){toast('There are no audits to export yet.');return}
  const name='QMF-All-Audits-Raw-'+isoLocal(new Date());
  if(format==='csv'){
    const data=rawAuditExportData(false);
    const quote=v=>{
      let s=String(v??'');
      if(typeof v==='string'&&/^[=+@\t\r-]/.test(s))s="'"+s;
      return '"'+s.replace(/"/g,'""')+'"';
    };
    saveDownload('\uFEFF'+[data.headers,...data.rows].map(r=>r.map(quote).join(',')).join('\r\n'),
      'text/csv;charset=utf-8',name+'.csv');
    return;
  }
  if(typeof XLSX==='undefined'){toast('Excel download is unavailable. Please refresh the page.');return}
  const data=rawAuditExportData(true), sheet=XLSX.utils.aoa_to_sheet([data.headers,...data.rows]);
  sheet['!cols']=data.headers.map(h=>({wch:['Counsellor','Auditor Name','Voice of Customer','Areas of Improvement','Audit Key'].includes(h)?28:18}));
  sheet['!autofilter']={ref:sheet['!ref']};
  const guide=XLSX.utils.aoa_to_sheet(rawParameterGuide());
  guide['!cols']=[{wch:16},{wch:25},{wch:100},{wch:12},{wch:16}];
  const book=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book,sheet,'Raw Audits');
  XLSX.utils.book_append_sheet(book,guide,'Parameter Guide');
  XLSX.writeFile(book,name+'.xlsx');
}
byId('rawCsv').onclick=()=>downloadRawAudits('csv');
byId('rawExcel').onclick=()=>downloadRawAudits('xlsx');


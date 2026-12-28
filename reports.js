// QMF reports follow the scorecard's worksheet layout.
function qmfReport(r){
  const d=r.raw||{}, answers=d.audit_answers||[], checks=d.ztp_checks||[];
  const max=checklist.reduce((sum,q)=>sum+Math.abs(q.weight),0);
  const scored=checklist.map((q,i)=>{
    const a=answers[i], w=Math.abs(q.weight);
    if(!['Yes','No','NA'].includes(a))return null;
    return q.type==='Fatal'?(a==='No'?-w:w):(a==='No'?0:w);
  });
  const complete=scored.every(n=>n!==null);
  const raw=complete?scored.reduce((a,b)=>a+b,0):null;
  const inferred=r.score*max/100;
  const final=Math.abs(inferred-Math.round(inferred))<0.02?Math.round(inferred):Number(inferred.toFixed(2));
  return {d,answers,checks,max,scored,raw,final,
    breach:d.ztp_breach==null?'':d.ztp_breach?'Yes':'No',
    metadata:[
      ['Counsellor Name',r.counselor],['Auditor Name',d.auditor_name||''],
      ['Audit Date',isoLocal(r.date)],['Lead ID / Call Reference',r.reference==='—'?'':r.reference],
      ['Date of Call',d.date_of_call||''],['Call Scenario',r.scenario==='—'?'':r.scenario]
    ]};
}
function qmfCsvRows(r){
  const s=qmfReport(r), rows=Array.from({length:68},()=>[]);
  const put=(n,...cells)=>rows[n-1]=cells;
  put(1,'Call Quality Audit – QMF Scorecard');
  s.metadata.forEach((pair,i)=>put(i+3,...pair));
  put(9,'Assigned Team Lead',r.lead);
  put(10,'ZTP Breach Observed?',s.breach);
  put(11,'Maximum Possible Score',s.max);
  put(12,'Raw Score (before ZTP)',s.raw??'');
  put(13,'FINAL SCORE',s.final);
  put(14,'Final Score %',r.score.toFixed(2)+'%');
  put(16,'Call Structure','Parameters','Weightage / Negative marking','Type','Auditor Response','Score Obtained');
  let section='';
  checklist.forEach((q,i)=>{
    put(17+i,q.section===section?'':q.section,q.prompt,q.weight,q.type,s.answers[i]||'',s.scored[i]??'');
    section=q.section;
  });
  put(58,'ZTP','ZTP breach observed on the call? (Yes = final score becomes 0)','Score → 0','ZTP',s.breach,'');
  ZTP_CHECKS.forEach((q,i)=>put(59+i,i===0?'Non - Scoring parameters (ZTP checks)':'',q,'Non-scoring','ZTP',s.checks[i]||'',''));
  put(67,'Voice of Customer (VOC)',s.d.voice_of_customer||'');
  put(68,'Areas of Improvement',s.d.areas_of_improvement||'');
  return rows;
}
function csvDownload(list,name){
  const quote=v=>{
    let s=String(v??'');
    if(typeof v==='string'&&/^[=+@\t\r-]/.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  };
  const rows=[];
  list.forEach((r,i)=>{if(i)rows.push([],[]);rows.push(...qmfCsvRows(r))});
  const csv='\uFEFF'+rows.map(row=>row.map(quote).join(',')).join('\r\n');
  saveDownload(csv,'text/csv;charset=utf-8',name+'.csv');
}
function pdfDownload(r){
  const s=qmfReport(r), W=842,H=595,margin=28, bottom=558;
  const widths=[100,405,72,65,70,72], xs=[margin];
  widths.forEach((w,i)=>xs.push(xs[i]+w));
  const pages=[],drawPages=[];
  let ops=[],draws=[],y=0,needsUnicode=false;
  const measureContext=typeof document!=='undefined'?document.createElement('canvas').getContext('2d'):null;
  const num=n=>Number(n.toFixed(2));
  const ascii=v=>String(v??'').normalize('NFKD').replace(/₹/g,'INR ')
    .replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"')
    .replace(/[\u2013\u2014]/g,'-').replace(/[^\x20-\x7e\n]/g,'');
  const literal=v=>ascii(v).replace(/\n/g,' ').replace(/([\\()])/g,'\\$1');
  const clean=v=>String(v??'').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[\u2013\u2014]/g,'-');
  const color=c=>c.map(num).join(' ');
  const rect=(x,top,w,h,fill,stroke)=>{
    draws.push({kind:'rect',x,top,w,h,fill,stroke});
    if(fill)ops.push(color(fill)+' rg');
    if(stroke)ops.push(color(stroke)+' RG 0.45 w');
    ops.push([num(x),num(H-top-h),num(w),num(h),'re',fill&&stroke?'B':fill?'f':'S'].join(' '));
  };
  const text=(x,top,value,size=9,bold=false,ink=[0.12,0.19,0.16])=>{
    if(ascii(value)!==clean(value))needsUnicode=true;
    draws.push({kind:'text',x,top,value:clean(value),size,bold,ink});
    ops.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color(ink)+' rg 1 0 0 1 '+num(x)+' '+num(H-top-size)+' Tm ('+literal(value)+') Tj ET');
  };
  // Conservative text measurements keep wrapped text inside its cell.
  const measure=(v,size)=>{
    if(measureContext){measureContext.font='bold '+size+'px Arial, sans-serif';return measureContext.measureText(v).width}
    return [...v].reduce((n,c)=>n+( " ilI.,:;!|'".includes(c)?0.29:'MW@%'.includes(c)?0.88:0.55),0)*size;
  };
  const wrap=(value,width,size=8.5)=>{
    const result=[];
    clean(value).split('\n').forEach(paragraph=>{
      let line='';
      for(const word of paragraph.split(/\s+/).filter(Boolean)){
        if(line&&measure(line+' '+word,size)>width){result.push(line);line=''}
        let rest=word;
        while(measure(rest,size)>width&&rest.length>1){
          let n=1;while(n<rest.length&&measure(rest.slice(0,n+1),size)<=width)n++;
          result.push(rest.slice(0,n));rest=rest.slice(n);
        }
        line+=(line?' ':'')+rest;
      }
      result.push(line);
    });
    return result.length?result:[''];
  };
  const green=[0.09,0.36,0.28], pale=[0.90,0.95,0.92], border=[0.77,0.82,0.79], white=[1,1,1];
  const tableHeader=()=>{
    const headers=['Call Structure','Parameters','Weight / +/-','Type','Response','Score'];
    headers.forEach((v,i)=>{rect(xs[i],y,widths[i],21,green,border);text(xs[i]+5,y+5,v,8,true,white)});
    y+=21;
  };
  const start=(first,table=false)=>{
    if(ops.length){pages.push(ops);drawPages.push(draws)}
    ops=[];draws=[];
    rect(0,0,W,31,green);
    text(margin,6,'Call Quality Audit - QMF Scorecard',15,true,white);
    text(625,10,'Audit date: '+isoLocal(r.date),9,false,white);
    y=41;
    if(first){
      const fields=[...s.metadata,['Assigned Team Lead',r.lead],['ZTP Breach Observed?',s.breach],
        ['Maximum Possible Score',s.max],['Raw Score (before ZTP)',s.raw??'Not recorded'],
        ['FINAL SCORE',s.final],['Final Score %',r.score.toFixed(1)+'%']];
      const w=(W-margin*2)/3;
      fields.forEach(([label,value],i)=>{
        const x=margin+(i%3)*w, top=y+Math.floor(i/3)*29;
        rect(x,top,w,29,i>=8?pale:white,border);
        text(x+6,top+3,label,7.5,true,green);
        const valueLine=wrap(value,w-12,9)[0]||'';
        text(x+6,top+13,valueLine,9,i>=10);
      });
      y+=Math.ceil(fields.length/3)*29+9;
    }
    if(table)tableHeader();
  };
  const ensure=(height,table=true)=>{
    if(y+height>bottom)start(false,table);
  };
  const row=(cells,index)=>{
    const lines=cells.map((c,i)=>wrap(c,widths[i]-10));
    const height=Math.max(...lines.map(a=>a.length))*10+8;
    ensure(height);
    lines.forEach((a,i)=>{
      rect(xs[i],y,widths[i],height,index%2?[0.97,0.98,0.97]:white,border);
      a.forEach((v,j)=>text(xs[i]+5,y+4+j*10,v,8.5,i===0));
    });
    y+=height;
  };
  start(true,true);
  let section='';
  checklist.forEach((q,i)=>{
    const label=q.section===section?'':q.section;
    row([label,q.prompt,q.weight,q.type,s.answers[i]||'',s.scored[i]??''],i);
    section=q.section;
  });
  ensure(20);rect(margin,y,W-2*margin,20,pale,border);text(margin+6,y+5,'Zero-tolerance checks',9,true,green);y+=20;
  row(['ZTP','ZTP breach observed on the call?','Score -> 0','ZTP',s.breach,''],0);
  ZTP_CHECKS.forEach((q,i)=>row([i===0?'Non-scoring ZTP checks':'',q,'Non-scoring','ZTP',s.checks[i]||'',''],i+1));
  const note=(label,value)=>{
    const lines=wrap(value||'Not recorded',W-2*margin-14,9);
    ensure(25,false);
    rect(margin,y,W-2*margin,19,pale,border);text(margin+6,y+4,label,9,true,green);y+=19;
    lines.forEach(line=>{
      ensure(13,false);rect(margin,y,W-2*margin,13,white,border);text(margin+6,y+2,line,9);y+=13;
    });
    y+=7;
  };
  note('Voice of Customer (VOC)',s.d.voice_of_customer);
  note('Areas of Improvement',s.d.areas_of_improvement);
  pages.push(ops);drawPages.push(draws);
  // Use the browser's fonts when the report contains characters outside the
  // PDF's built-in font encoding. This also preserves multilingual notes.
  if(needsUnicode&&measureContext){
    const images=drawPages.map((commands,i)=>{
      const canvas=document.createElement('canvas');canvas.width=W*2;canvas.height=H*2;
      const ctx=canvas.getContext('2d');ctx.scale(2,2);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
      const rgb=c=>'rgb('+c.map(v=>Math.round(v*255)).join(',')+')';
      commands.forEach(c=>{
        if(c.kind==='rect'){
          if(c.fill){ctx.fillStyle=rgb(c.fill);ctx.fillRect(c.x,c.top,c.w,c.h)}
          if(c.stroke){ctx.strokeStyle=rgb(c.stroke);ctx.lineWidth=0.45;ctx.strokeRect(c.x,c.top,c.w,c.h)}
        }else{
          ctx.font=(c.bold?'bold ':'')+c.size+'px Arial, sans-serif';ctx.fillStyle=rgb(c.ink);ctx.textBaseline='top';ctx.fillText(c.value,c.x,c.top);
        }
      });
      ctx.font='8px Arial, sans-serif';ctx.fillStyle='#596b61';ctx.fillText('Page '+(i+1)+' of '+drawPages.length,730,579);
      return atob(canvas.toDataURL('image/jpeg',0.94).split(',')[1]);
    });
    const objects=['<< /Type /Catalog /Pages 2 0 R >>',''];
    objects[1]='<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>';
    images.forEach((jpeg,i)=>{
      const content='q '+W+' 0 0 '+H+' 0 0 cm /Im0 Do Q';
      objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /XObject << /Im0 '+(5+3*i)+' 0 R >> >> /Contents '+(4+3*i)+' 0 R >>',
        '<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream',
        '<< /Type /XObject /Subtype /Image /Width '+(W*2)+' /Height '+(H*2)+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n'+jpeg+'\nendstream');
    });
    let binary='%PDF-1.4\n',offsets=[];
    objects.forEach((obj,i)=>{offsets.push(binary.length);binary+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'});
    const xref=binary.length;
    binary+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+
      'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';
    saveDownload(Uint8Array.from(binary,c=>c.charCodeAt(0)&255),'application/pdf',auditFilename(r)+'.pdf');
    return;
  }
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
  objects[1]='<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(5+2*i)+' 0 R').join(' ')+'] >>';
  pages.forEach((commands,i)=>{
    commands.push('BT /F1 8 Tf 0.35 0.42 0.38 rg 1 0 0 1 730 16 Tm (Page '+(i+1)+' of '+pages.length+') Tj ET');
    const content=commands.join('\n');
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(6+2*i)+' 0 R >>',
      '<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream');
  });
  let pdf='%PDF-1.4\n',offsets=[];
  objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'});
  const xref=pdf.length;
  pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+
    'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';
  saveDownload(pdf,'application/pdf',auditFilename(r)+'.pdf');
}

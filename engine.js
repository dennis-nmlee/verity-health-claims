/* Verity: fully synthetic, policy-configured prototype. Monetary units are integer cents. */
'use strict';
const markets={
 CN:{label:'Mainland China',native:'中国内地',currency:'CNY',prefix:'RMB',scheme:'Basic medical insurance / 基本医保',code:'ICD-10 / local fee code',locale:'zh-CN',limit:100000000,deductible:200000,copay:1000},
 SG:{label:'Singapore',native:'新加坡',currency:'SGD',prefix:'S$',scheme:'Other payer / MediShield Life (illustrative)',code:'ICD-10 / TOSP reference',locale:'en-SG',limit:8000000,deductible:200000,copay:1000},
 HK:{label:'Hong Kong',native:'香港',currency:'HKD',prefix:'HK$',scheme:'Other insurer / 其他保险',code:'ICD-10 / procedure reference',locale:'en-HK',limit:50000000,deductible:200000,copay:0}
};
const clone=x=>JSON.parse(JSON.stringify(x));
const cents=n=>Math.round(Number(n)*100);
function number(n){return Number.isSafeInteger(n)&&n>=0}
function validate(c){
 const err=[]; if(!markets[c.market])err.push('Invalid market');
 for(const k of ['annualLimit','usedLimit','deductible','copay','fixedBenefit'])if(!number(c.policy[k]))err.push('Invalid '+k);
 if(c.policy.copay>10000)err.push('Co-pay must be 0–100%');
 if(c.policy.usedLimit>c.policy.annualLimit)err.push('Used limit exceeds annual limit');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(c.policy.start||'')||!/^\d{4}-\d{2}-\d{2}$/.test(c.policy.end||'')||c.policy.start>c.policy.end)err.push('Invalid policy dates');
 if(!['indemnity','fixed'].includes(c.policy.type))err.push('Invalid benefit type');
 if(!c.lines.length)err.push('Add at least one charge');
 if(c.lines.length>100)err.push('Maximum 100 line items');
 for(const l of c.lines){if(!Number.isInteger(l.qty)||l.qty<1||l.qty>999)err.push('Invalid quantity: '+l.name);if(!number(l.unit)||l.unit>100000000||!number(l.other)||!number(l.peer))err.push('Invalid amount: '+l.name);if(l.other>l.qty*l.unit)err.push('Other payer exceeds charge: '+l.name);if(!l.name.trim())err.push('Missing service description');}
 return err;
}
function calculate(c){
 const errors=validate(c); if(errors.length)return {errors};
 let remainingDed=c.policy.deductible, remainingLimit=Math.max(0,c.policy.annualLimit-c.policy.usedLimit),rows=[];
 const sums={billed:0,other:0,excluded:0,deductible:0,copay:0,limitExcess:0,payable:0,patient:0};
 // Coverage rule applied to residual after coordination. No automatic clinical conclusion.
 const eligible=c.policy.active&&c.policy.inForce&&!c.policy.waiting&&c.service.date>=c.policy.start&&c.service.date<=c.policy.end;
 const fixed=c.policy.type==='fixed';
 for(const l of c.lines){
  const billed=l.qty*l.unit, residual=billed-l.other;
  const excluded=(!eligible||!l.covered)?residual:0, base=residual-excluded;
  const deductible=fixed?0:Math.min(remainingDed,base);remainingDed-=deductible;
  const after=base-deductible,copay=fixed?0:Math.round(after*c.policy.copay/10000);
  const potential=after-copay,payable=fixed?0:Math.min(remainingLimit,potential);
  const limitExcess=fixed?0:potential-payable;remainingLimit-=payable;
  const patient=residual-payable;
  const row={...l,billed,excluded,deductible,copay,limitExcess,payable,patient};rows.push(row);
  sums.billed+=billed;sums.other+=l.other;sums.excluded+=excluded;sums.deductible+=deductible;sums.copay+=copay;sums.limitExcess+=limitExcess;sums.payable+=payable;sums.patient+=patient;
 }
 const benefit=fixed&&eligible&&c.lines.some(l=>l.covered)?Math.min(remainingLimit,c.policy.fixedBenefit):0;
 return {errors:[],rows,...sums,fixed,benefit,disbursement:fixed?benefit:sums.payable,remaining:remainingLimit-benefit,eligible};
}
function signals(c,claims){
 const calc=calculate(c),out=[];
 const add=(id,title,detail,severity,evidence)=>out.push({id,title,detail,severity,evidence});
 if(calc.errors.length){add('invalid','Invalid input',calc.errors.join('; '),'critical','Line items');return out}
 if(!calc.eligible)add('eligibility','Eligibility needs review','Policy not active/in-force, service outside coverage dates or waiting period applies. Verify policy evidence.','critical','Policy schedule');
 if(!c.docs.invoice)add('invoice','Invoice missing','Obtain an itemised medical invoice.','critical','Invoice');
 if(!c.docs.settlement&&calc.other>0)add('cob','Other payer evidence missing','Other payer amounts require a settlement statement.','critical','Other payer statement');
 if(!c.docs.discharge&&c.service.type==='Inpatient')add('clinical','Clinical evidence missing','Obtain discharge summary or supporting report.','critical','Clinical report');
 if(c.policy.preexistingReview)add('preexisting','Pre-existing condition review','Verify actual disclosure, policy terms and clinical evidence. No automatic clinical inference.','critical','Policy schedule / clinical report');
 if(c.policy.clinicalReview)add('medical','Medical necessity review','Obtain a documented human clinical assessment; the system does not decide medical necessity.','critical','Clinical report');
 if(!c.payeeVerified)add('payee','Payee unverified','Verify recipient against the authorised beneficiary/provider.','critical','Payee record');
 const matches=claims.filter(x=>x.id!==c.id&&x.market===c.market&&((x.invoice&&x.invoice===c.invoice)||(x.member===c.member&&x.service.date===c.service.date&&x.service.provider===c.service.provider)));
 if(matches.length)add('duplicate','Potential duplicate claim','Matching invoice or member/date/provider: '+matches.map(x=>x.id).join(', '),'critical','Claim match');
 for(const l of c.lines){
  if(l.peer>0&&l.unit>l.peer*1.5)add('peer-'+l.id,'Unit price above peer reference',l.name+' is '+(l.unit/l.peer).toFixed(2)+'× the illustrative reference. Review case mix and clinical justification.','review','Line '+l.id);
  if(l.qty>3&&l.name.toLowerCase().includes('imaging'))add('frequency-'+l.id,'Repeated imaging',l.qty+' units; review if clinically justified.','review','Line '+l.id);
 }
 if(c.preauth>0&&calc.billed>c.preauth*1.2)add('preauth','Pre-authorisation variance','Actual bill exceeds estimate by '+((calc.billed/c.preauth-1)*100).toFixed(0)+'%.','review','Pre-authorisation estimate');
 return out;
}
function unresolved(c,claims){return signals(c,claims).filter(s=>!c.resolutions[s.id]||c.resolutions[s.id].signature!==s.detail)}
function log(c,action,actor,detail){c.history.push({time:new Date().toISOString(),action,actor,detail})}
function invalidate(c,reason){c.status='Draft';c.maker=null;c.checker=null;c.approvedAmount=null;c.resolutions={};log(c,'Reassessment required','Analyst Chen',reason)}
function resolve(c,claims,id,note,actor){
 const sig=signals(c,claims).find(x=>x.id===id);if(!sig)throw Error('Signal no longer present');
 if(!note||note.trim().length<8)throw Error('Provide a substantive evidence-based explanation');
 if(['invalid','eligibility','invoice','cob','clinical','payee','preexisting','medical'].includes(id))throw Error('Correct the underlying data or supply evidence before clearance');
 c.resolutions[id]={note:note.trim(),actor,signature:sig.detail,time:new Date().toISOString()};log(c,'Signal reviewed',actor,sig.title+': '+note.trim());
}
function submit(c,claims,actor){
 if(c.status==='Paid')throw Error('Paid claims cannot be resubmitted');
 const r=calculate(c);if(r.errors.length)throw Error(r.errors.join('; '));if(unresolved(c,claims).length)throw Error('Resolve all outstanding evidence and risk checks first');
 if(!r.eligible)throw Error('Eligibility not confirmed');c.status='Pending approval';c.maker=actor;c.checker=null;c.approvedAmount=null;log(c,'Submitted for independent review',actor,String(r.disbursement/100)+' '+markets[c.market].currency);
}
function approve(c,claims,actor){
 if(c.status!=='Pending approval'||!c.maker)throw Error('Submit for review first');if(actor===c.maker)throw Error('Maker and checker must differ');
 if(unresolved(c,claims).length)throw Error('Unresolved checks');const r=calculate(c);if(r.errors.length||!r.eligible)throw Error('Calculation not approved');
 c.status='Approved';c.checker=actor;c.approvedAmount=r.disbursement;log(c,'Approved by checker',actor,'Approved '+r.disbursement/100+' '+markets[c.market].currency);
}
function pay(c,claims,actor){
 if(c.status!=='Approved'||!c.checker)throw Error('Independent approval required');const r=calculate(c);if(r.errors.length||unresolved(c,claims).length||r.disbursement!==c.approvedAmount)throw Error('Reassessment required');
 c.status='Paid';c.paidAmount=r.disbursement;log(c,'Simulated settlement',actor,'No funds transferred. '+r.disbursement/100+' '+markets[c.market].currency);
}
function seed(){
 const result=[];
 const itemsCN=[['Bed (ward)','床位费',2,500,600,500,true],['Antibiotics','抗感染药物',1,6000,2500,6000,true],['Imaging','影像检查',1,4000,2000,4000,true],['Treatment','治疗费',1,8000,4500,8000,true],['Medical supplies','医用材料',1,10000,3400,5000,true],['Other (noncovered)','其他（不予保障）',1,3000,0,3000,false]];
 const itemsSG=[['Ward','病房',2,900,0,900,true],['Surgical fee','手术费',1,18900,0,15000,true],['Anaesthesia','麻醉',1,5200,0,5000,true],['Consumables','耗材',1,580,0,580,true]];
 const itemsHK=[['Room','病房',4,3000,0,3000,true],['Doctor fee','医生费用',1,2500,0,2500,true],['CT imaging','CT影像',2,2400,0,2400,true],['Lab','化验',1,1200,0,1200,true],['Medication','药物',1,3500,0,3500,true],['Other','其他',1,4000,0,4000,false]];
 for(const market of ['CN','SG','HK']){
  const m=markets[market],data=market==='CN'?itemsCN:market==='SG'?itemsSG:itemsHK;
  for(let i=0;i<4;i++){
   let id=market+'-2026-'+String((market==='CN'?8731:market==='SG'?962:2418)+i).padStart(6,'0');
   let lines=data.map((r,j)=>({id:'L'+(j+1),name:r[0],native:r[1],qty:r[2],unit:cents(r[3]*(i===0?1:0.65+0.15*i)),other:cents(r[4]*(i===0?1:0.65+0.15*i)),peer:cents(r[5]),covered:r[6]}));
   const c={id,market,member:market+'-M'+(i+101),name:'Member '+(i+1),invoice:market+'-INV-'+(i+901),policy:{active:true,inForce:true,waiting:false,start:'2026-01-01',end:'2026-12-31',preexistingReview:false,clinicalReview:false,type:'indemnity',annualLimit:m.limit,usedLimit:Math.round(m.limit*0.136),deductible:m.deductible,copay:m.copay,fixedBenefit:cents(300)},service:{provider:market==='CN'?'Huanyu Demo Hospital (Shanghai)':market==='SG'?'Rivermere Demo Medical Centre':'Harbourview Demo Hospital',date:'2026-03-'+String(18+i).padStart(2,'0'),diagnosis:'Pneumonia · J18.9 (illustrative)',type:'Inpatient'},payType:i===0?'Cashless':'Reimbursement',payeeVerified:i!==2,preauth:0,docs:{invoice:i!==2,settlement:i!==2,discharge:true},lines,resolutions:{},status:'Draft',maker:null,checker:null,approvedAmount:null,paidAmount:null,appeals:[],history:[{time:'2026-03-18T08:00:00Z',action:'Intake',actor:'Analyst Chen',detail:'Synthetic claim created'},{time:'2026-03-19T08:00:00Z',action:'Evidence captured',actor:'Analyst Chen',detail:'Synthetic source records attached'}]};
   if(i===1){c.member=market+'-M101';c.invoice=market+'-INV-901';c.service.date='2026-03-18'} // deliberately duplicate only against case 1
   if(i===3){c.policy.type='fixed';c.policy.fixedBenefit=cents(500);c.service.type='Outpatient';c.docs.settlement=true}
   result.push(c)
  }
 }
 return result;
}
const api={markets,clone,cents,validate,calculate,signals,unresolved,log,invalidate,resolve,submit,approve,pay,seed};
if(typeof module!=='undefined')module.exports=api;else window.VerityEngine=api;

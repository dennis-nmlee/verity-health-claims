'use strict';const assert=require('node:assert/strict'),E=require('./engine');let cs=E.seed(),c=cs[0],r=E.calculate(c),n=0;
function check(name,fn){fn();n++;console.log('PASS',name)}
check('China example 32000/13000/12600/6400',()=>{assert.equal(r.billed,3200000);assert.equal(r.other,1300000);assert.equal(r.payable,1260000);assert.equal(r.patient,640000);assert.equal(r.deductible,200000);assert.equal(r.copay,140000);assert.equal(r.excluded,300000)});
check('All seed bills reconcile to cent',()=>{for(const x of cs){let z=E.calculate(x);assert.equal(z.errors.length,0);assert.equal(z.billed,z.other+z.payable+z.patient);for(const l of z.rows)assert.equal(l.billed,l.other+l.payable+l.patient)}});
check('Duplicate signal and price signal',()=>{let ids=E.signals(c,cs).map(s=>s.id);assert(ids.includes('duplicate'));assert(ids.includes('peer-L5'))});
check('Initial case cannot submit',()=>assert.throws(()=>E.submit(c,cs,'Analyst Chen')));
check('Review duplicate with substantive evidence and peer flag',()=>{for(const s of E.unresolved(c,cs))E.resolve(c,cs,s.id,'Synthetic reviewer explanation','Analyst Chen');assert.equal(E.unresolved(c,cs).length,0)});
check('Submission and independent approval',()=>{E.submit(c,cs,'Analyst Chen');assert.equal(c.status,'Pending approval');assert.throws(()=>E.approve(c,cs,'Analyst Chen'));E.approve(c,cs,'Reviewer Wang');assert.equal(c.approvedAmount,1260000)});
check('Simulation enforces approved amount',()=>{let copy=E.clone(c);copy.lines[0].unit+=1;assert.throws(()=>E.pay(copy,cs,'Finance Lee'));E.pay(c,cs,'Finance Lee');assert.equal(c.status,'Paid');assert.equal(c.paidAmount,1260000)});
check('Missing evidence cannot be dismissed by note',()=>{assert.throws(()=>E.resolve(cs[2],cs,'invoice','No actual invoice supplied','Analyst Chen'))});
check('Changed source invalidates approval and prior signal resolution',()=>{let x=E.clone(c);E.invalidate(x,'changed');assert.equal(x.status,'Draft');assert.equal(x.approvedAmount,null);assert.equal(Object.keys(x.resolutions).length,0)});
check('Fixed benefit independent from medical allocation',()=>{let x=cs[3],z=E.calculate(x);assert.equal(z.fixed,true);assert.equal(z.disbursement,50000);assert.equal(z.payable,0);assert.equal(z.billed,z.other+z.patient)});
check('Waiting period blocks settlement',()=>{let x=E.clone(c);x.policy.waiting=true;assert.equal(E.calculate(x).payable,0);assert(E.signals(x,cs).some(s=>s.id==='eligibility'))});
check('Annual limit enforced',()=>{let x=E.clone(c);x.policy.usedLimit=x.policy.annualLimit-100;assert.equal(E.calculate(x).payable,100)});
check('Invalid other payer allocation rejected',()=>{let x=E.clone(c);x.lines[0].other=x.lines[0].unit*x.lines[0].qty+1;assert(E.calculate(x).errors.length)});
check('0% coinsurance 14000',()=>{let x=E.clone(c);x.policy.copay=0;assert.equal(E.calculate(x).payable,1400000)});
check('Random expense invariant (500 scenarios)',()=>{let seed=12;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);for(let i=0;i<500;i++){let x=E.clone(c);x.policy.copay=Math.floor(rand()*10001);x.policy.deductible=Math.floor(rand()*500000);x.policy.usedLimit=Math.floor(rand()*x.policy.annualLimit);x.lines.forEach(l=>{l.qty=1+Math.floor(rand()*5);l.unit=Math.floor(rand()*100000);l.other=Math.floor(rand()*l.qty*l.unit);l.covered=rand()>.3});let z=E.calculate(x);assert.equal(z.errors.length,0);assert.equal(z.billed,z.other+z.payable+z.patient);assert(z.payable>=0&&z.patient>=0&&z.remaining>=0);assert.equal(z.patient,z.excluded+z.deductible+z.copay+z.limitExcess)}})
console.log(n+' test groups passed');

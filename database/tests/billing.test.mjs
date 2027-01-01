import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { billingAction } from './billing-actions.mjs';
import { db } from './isolated.mjs';

const client={uid:randomUUID(),admin:false};
const other={uid:randomUUID(),admin:false};
const admin={uid:randomUUID(),admin:true,careCase:{id:randomUUID(),case_number:'LOCAL',client_profile_id:client.uid}};
const share={action:'share',version:1,lines:[
  {bucket:'agency_fee',label:'Coordination',quantity:2,cents:5000},
  {bucket:'third_party_estimate',label:'Hotel',quantity:1,cents:30000},
]};
const [first]=await billingAction(admin,share);
assert.equal(first.offer.caseNumber,admin.careCase.case_number);
assert.equal(first.offer.items.length,2);
assert.equal((await db.query('select sent_channel from public.quotes where id=$1',[first.id])).rows[0].sent_channel,'portal');
await assert.rejects(db.query("update public.quotes set status='accepted' where id=$1",[first.id]),/locked/);
await assert.rejects(db.query("update public.quotes set notes='changed' where id=$1",[first.id]),/locked/);
await db.transaction(async tx=>{
  await tx.exec('set local role authenticated');
  await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[client.uid]);
  const {rows}=await tx.query('select public.review_quote($1) as offer',[first.id]);
  assert.equal(rows[0].offer.revision,first.offer.revision);
});
const choice={action:'decide',id:first.id,revision:first.offer.revision,choice:'rejected',reason:'Change dates'};
assert.deepEqual(await billingAction(other,{action:'list'}),[]);
await assert.rejects(billingAction(other,choice));
await assert.rejects(billingAction(client,{...choice,revision:randomUUID()}));
await assert.rejects(billingAction(client,share));
const [declined]=await billingAction(client,choice);
assert.equal(declined.status,'rejected');
assert.equal(declined.invoice_id,null);
assert.equal(declined.offer.reason,'Change dates');
await assert.rejects(billingAction(client,{...choice,choice:'accepted'}));
await assert.rejects(billingAction(admin,{...share,validUntil:'2000-01-01'}));
const [second]=await billingAction(admin,{...share,version:2});
const accept={action:'decide',id:second.id,revision:second.offer.revision,choice:'accepted'};
const results=await Promise.allSettled([billingAction(client,accept),billingAction(client,accept)]);
assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
const [accepted]=await billingAction(admin,{action:'list'});
assert.equal(accepted.status,'accepted');
assert.ok(accepted.offer.invoice);
const payment={action:'simulate',id:accepted.invoice_id,cents:4000,previous:0,status:'succeeded'};
await assert.rejects(billingAction(client,payment));
await billingAction(admin,{...payment,status:'failed'});
const [partial]=await billingAction(admin,payment);
assert.equal(partial.invoice_status,'partially_paid');
assert.equal(Number(partial.paid),4000);
await assert.rejects(billingAction(admin,payment));
await assert.rejects(billingAction(admin,{...payment,previous:4000,cents:6001}));
await billingAction(admin,{...payment,previous:4000,cents:6000});
const [paid]=await billingAction(client,{action:'list'});
assert.equal(paid.payments.length,3);
assert.equal(paid.invoice_status,'paid');
assert.equal(Number(paid.paid),10000);
assert.deepEqual(await billingAction(other,{action:'list'}),[]);
assert.equal((await db.query('select * from public.invoices where third_party_amount_cents=0')).rows.length,1);
console.log('Billing decisions, isolation, invoice generation and payment simulations passed');
await db.close();

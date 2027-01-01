import { db } from './isolated.mjs';

// Only used by the in-memory review server. No network calls or payment provider.
export async function billingAction({ uid, admin, careCase }, input) {
  return db.transaction(async tx => {
    const rows = async (sql, args=[]) => (await tx.query(sql,args)).rows;
    await rows('insert into auth.users(id) values($1) on conflict do nothing',[uid]);
    if (admin) {
      await rows("insert into public.user_roles(profile_id,role) values($1,'agency_admin') on conflict do nothing",[uid]);
      await rows("insert into public.admin_staff(profile_id,staff_role,job_title) values($1,'agency_admin','Review') on conflict do nothing",[uid]);
    }
    if (input.action==='share') {
      if (!admin || !careCase || careCase.client_profile_id===uid) throw Error('Choose another client’s case');
      await rows('insert into auth.users(id) values($1) on conflict do nothing',[careCase.client_profile_id]);
      await rows("insert into public.cases(id,case_number,client_profile_id,title) values($1,$2,$3,'Local billing') on conflict do nothing",
        [careCase.id,careCase.case_number,careCase.client_profile_id]);
    }
    await tx.exec('set local role authenticated');
    await rows("select set_config('request.jwt.claim.sub',$1,true)",[uid]);
    if (input.action==='share') {
      if (!Array.isArray(input.lines) || !input.lines.length || input.lines.length>50) throw Error('Check line items');
      const [q]=await rows(`insert into public.quotes(case_id,client_profile_id,version,valid_until,created_by)
        values($1,$2,$3,$4,$5) returning id`,[careCase.id,careCase.client_profile_id,input.version,input.validUntil||null,uid]);
      for(const [index,line] of input.lines.entries()) {
        if (!Number.isSafeInteger(line.cents) || line.cents<0 || line.cents>1e10 ||
          !Number.isInteger(line.quantity) || line.quantity<1 || line.quantity>1000 ||
          typeof line.label!=='string' || line.label.length>200) throw Error('Check line items');
        await rows(`insert into public.quote_items(quote_id,cost_bucket,description,quantity,unit_amount_cents,line_total_cents,sort_order)
          values($1,$2,$3,$4,$5,$6,$7)`,[q.id,line.bucket,line.label,line.quantity,line.cents,line.cents*line.quantity,index]);
      }
      await rows('select public.publish_quote($1)',[q.id]);
    } else if (input.action==='decide' && !admin && ['accepted','rejected'].includes(input.choice)) {
      await rows('select public.review_quote($1,$2,$3,$4)',[input.id,input.revision,input.choice,input.reason||null]);
    } else if (input.action==='simulate' && admin) {
      const [inv]=await rows("select * from public.invoices where id=$1 and status in ('issued','partially_paid') for update",[input.id]);
      if (!inv || !Number.isSafeInteger(input.cents) || input.cents<=0 ||
        input.cents>inv.agency_fee_amount_cents-inv.amount_paid_cents ||
        !['failed','succeeded'].includes(input.status)) throw Error('Check the outstanding balance');
      // A balance check prevents a retry from applying the same installment twice.
      if (Number(inv.amount_paid_cents)!==input.previous) throw Error('Refresh the balance');
      await rows(`insert into public.payments(invoice_id,case_id,client_profile_id,amount_cents,status,recorded_by,
        provider_name,external_reference,verification_source,receipt_number)
        values($1,$2,$3,$4,$5,$6,'Local simulation','TEST-'||gen_random_uuid(),
          case when $5='succeeded' then 'manual_override' else 'unverified' end,
          case when $5='succeeded' then 'TEST-'||left(gen_random_uuid()::text,8) end)`,
        [inv.id,inv.case_id,inv.client_profile_id,input.cents,input.status,uid]);
      if(input.status==='succeeded') await rows(`update public.invoices set amount_paid_cents=amount_paid_cents+$2,
        status=case when amount_paid_cents+$2=agency_fee_amount_cents then 'paid' else 'partially_paid' end
        where id=$1`,[inv.id,input.cents]);
    } else if(input.action!=='list') throw Error('Invalid action');

    return rows(`select q.id,q.quote_number,q.version,q.currency,q.status,q.valid_until::text,
      q.agency_fee_total_cents as fee,q.third_party_estimate_cents as estimate,
      public.review_quote(q.id) as offer,i.id as invoice_id,i.status as invoice_status,i.amount_paid_cents as paid,
      (select jsonb_agg(jsonb_build_object('amount',p.amount_cents,'status',p.status,'receipt',p.receipt_number,
       'at',p.created_at) order by p.created_at desc) from public.payments p where p.invoice_id=i.id) as payments
      from public.quotes q left join public.invoices i on i.quote_id=q.id
      where q.status<>'draft' and ($1::boolean or q.client_profile_id=auth.uid()) order by q.updated_at desc,q.id`,[admin]);
  });
}

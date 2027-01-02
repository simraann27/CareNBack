import { db, run } from './isolated.mjs';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const id = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
await db.exec(readFileSync(new URL('./provider-rollback.sql', import.meta.url), 'utf8'));
console.log('Rollback-only provider lifecycle passed');
await db.exec(readFileSync(new URL('./vendor-workspace.sql', import.meta.url), 'utf8'));
console.log('Vendor workspace tests passed');
await db.exec(readFileSync(new URL('./care-workflow.sql', import.meta.url), 'utf8'));
console.log('Care workflow passed and rolled back');
const login = (n) =>
  db.exec(`reset role; set request.jwt.claim.sub='${id(n)}'; set role authenticated;`);
const path = id(1) + '/' + id(5) + '.pdf';
const submit = (path) =>
  run(
    `select public.submit_provider_application('Clinic','12345678','Delhi',array['${id(4)}'::uuid],'${path}','credential.pdf')`,
  );
const upload = (path) =>
  run(`insert into storage.objects(bucket_id,name) values('provider-documents','${path}')`);
await db.exec(`
  insert into auth.users(id) values ('${id(1)}'),('${id(2)}'),('${id(3)}');
  insert into public.user_roles(profile_id,role) values ('${id(2)}','agency_admin');
  insert into public.service_categories(id,slug,name) values ('${id(4)}','clinic','Clinic');
`);
await login(1);
await run(`insert into public.client_profiles(profile_id, emergency_contact_phone)
  values ('${id(1)}', '+12025550100')`);
await assert.rejects(run("update public.client_profiles set emergency_contact_phone='123'"), /client_emergency_contact_format/);
await login(3);
assert.deepEqual(await run('select emergency_contact_phone from public.client_profiles'), []);
assert.deepEqual(await run('update public.client_profiles set emergency_contact_phone=null returning profile_id'), []);
await login(1);
assert.equal((await run('select emergency_contact_phone from public.client_profiles'))[0].emergency_contact_phone, '+12025550100');
await run('update public.client_profiles set emergency_contact_phone=null');
await db.exec('reset role');
console.log('Emergency contact validation and client isolation passed');
const provision = readFileSync(
  new URL('../operations/provision-owner.sql', import.meta.url),
  'utf8',
);
await assert.rejects(db.exec(provision), /Confirmed owner ID required/);
await db.exec(`set careback.verified_owner_id='${id(2)}'`);
await assert.rejects(db.exec(provision), /Existing active verified administrator required/);
await db.exec(
  `update auth.users set email_confirmed_at=now(), last_sign_in_at=now() where id='${id(2)}'`,
);
await db.exec(provision);
await assert.rejects(db.exec(provision), /Staff record exists/);
await login(2);
assert.equal((await run('select private.is_super_admin() allowed'))[0].allowed, true);
await assert.rejects(
  run("select public.grant_provider_role('" + id(2) + "')"),
  /Only an active administrator/,
);
await login(1);
await assert.rejects(
  run("select public.grant_provider_role('" + id(1) + "')"),
  /Only an active administrator/,
);
await assert.rejects(submit(path), /Vendor access must be granted/);
await assert.rejects(upload(path), /row-level security/);
await login(2);
await run("select public.grant_provider_role('" + id(1) + "')");
await login(1);
assert.deepEqual(
  (
    await run(
      "select role from public.user_roles where profile_id='" + id(1) + "' order by role::text",
    )
  ).map((r) => r.role),
  ['client', 'provider'],
);
assert.equal((await run("select public.vendor_view('overview') as v"))[0].v.setup, true);
await assert.rejects(submit(path), /Upload a new credential/);
await upload(path);
const provider = (await submit(path))[0].submit_provider_application;
const review = (action) =>
  run(`select public.process_provider_application('${provider}','${action}','Review')`);
const role = async () => (await run("select private.has_role('provider') allowed"))[0].allowed;
assert.equal(await role(), false);
await assert.rejects(run("select public.update_provider_phone('11111111')"), /approved provider/);
await assert.rejects(review('approve'), /Active admin/);
await assert.rejects(submit(path), /not open/);
assert.equal((await run('delete from storage.objects returning id')).length, 0);
await login(3);
for (const table of ['public.provider_profiles', 'public.provider_documents', 'storage.objects'])
  assert.deepEqual(await run('select * from ' + table), []);
await login(2);
await assert.rejects(review('approve'), /Verify the latest/);
await review('request_corrections');
await login(1);
const revised = id(1) + '/' + id(6) + '.pdf';
await upload(revised);
assert.equal((await submit(revised))[0].submit_provider_application, provider);
await login(2);
await run(
  `update public.provider_documents set verification_status='verified' where storage_path='${revised}'`,
);
await review('approve');
await login(1);
assert.equal(await role(), true);
await run("select public.update_provider_phone('11111111')");
assert.equal(
  (await run('select contact_phone from public.provider_profiles'))[0].contact_phone,
  '11111111',
);
await assert.rejects(
  run('update public.provider_public_profiles set is_published=true'),
  /permission denied/,
);
assert.deepEqual(
  await run("update public.provider_profiles set verification_notes='x' returning id"),
  [],
);
assert.equal(
  (await run('select is_published from public.provider_public_profiles'))[0].is_published,
  false,
);
await login(2);
await run(`select public.set_provider_listing_published('${provider}',true)`);
await review('suspend');
await login(1);
assert.equal(await role(), false);
await login(2);
await review('reactivate');
await login(1);
assert.equal(await role(), true);
await db.exec(
  `reset role; update public.admin_staff set is_active=false; update public.profiles set account_status='suspended' where id='${id(1)}'`,
);
await login(2);
assert.deepEqual(await run("select role from public.user_roles where role='agency_admin'"), []);
await assert.rejects(review('suspend'), /Active admin/);
await login(1);
assert.equal(await role(), false);
assert.deepEqual(await run('select * from public.provider_documents'), []);
await db.close();
console.log('Provider workflow and access checks passed');

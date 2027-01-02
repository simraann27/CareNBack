// Loopback-only review of the care workflow. No live Supabase credentials or persistent data.
import { db } from './isolated.mjs';
import { fileURLToPath } from 'node:url';
const client = '10000000-0000-4000-8000-000000000001';
const admin = '10000000-0000-4000-8000-000000000002';
const applicant = '10000000-0000-4000-8000-000000000004';
const vendor = '10000000-0000-4000-8000-000000000003';
const demos = ['hotel', 'hospital', 'pharmacy', 'travel-agency'].map((slug, i) => ({
  slug,
  id: '10000000-0000-4000-8000-00000000000' + (i + 5),
  port: 5185 + i,
}));
await db.exec(`
do $$
declare cat uuid; pid uuid; path text:='${vendor}/'||gen_random_uuid()||'.pdf';
begin
 insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)
 values ('${client}','client@example.invalid',now(),'{"full_name":"Demo Client"}'),
 ('${admin}','admin@example.invalid',now(),'{"full_name":"Demo Coordinator"}'),
 ('${applicant}','applicant@example.invalid',now(),'{"full_name":"Demo Applicant"}'),
 ('${vendor}','vendor@example.invalid',now(),'{"full_name":"Demo Provider"}');
 insert into public.user_roles(profile_id,role) values('${admin}','agency_admin');
 insert into public.admin_staff(profile_id,staff_role,job_title) values('${admin}','agency_admin','Demo Coordinator');
 insert into public.service_categories(name,slug) values('Doctor','doctor') returning id into cat;
 insert into public.service_categories(name,slug,sort_order) values ('Hotel','hotel',10),('Hospital','hospital',20),('Pharmacy','pharmacy',30),('Diagnostic Lab','diagnostic-lab',40),('Travel / Transport','travel-transport',70),('Other','other',90);
 set local role authenticated;
 perform set_config('request.jwt.claim.sub','${admin}',true);
 perform public.grant_provider_role('${vendor}');
 perform public.grant_provider_role('${applicant}');
 perform set_config('request.jwt.claim.sub','${vendor}',true);
 insert into storage.objects(bucket_id,name,metadata) values('provider-documents',path,'{"size":1024,"mimetype":"application/pdf"}');
 pid:=public.vendor_profile('Demo Clinic','12345678','Delhi',null,null,
 jsonb_build_object(cat::text,jsonb_build_object('Specialty','Consultation')),array[cat],path,'test.pdf');
 perform set_config('request.jwt.claim.sub','${admin}',true);
 update public.provider_documents set verification_status='verified',reviewed_by='${admin}',reviewed_at=now() where provider_profile_id=pid;
 perform public.process_provider_application(pid,'approve');
end $$;`);
for (const { slug, id } of demos) {
  await db.exec(`do $$
 declare cat uuid; pid uuid; label text; path text:='${id}/'||gen_random_uuid()||'.pdf';
 begin
 select id,name into strict cat,label from public.service_categories where slug='${slug}';
 insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values('${id}','${slug}@example.invalid',now(),jsonb_build_object('full_name','Demo '||label));
 set local role authenticated;
 perform set_config('request.jwt.claim.sub','${admin}',true);
 perform public.grant_provider_role('${id}');
 perform set_config('request.jwt.claim.sub','${id}',true);
 insert into storage.objects(bucket_id,name,metadata) values('provider-documents',path,'{"size":1024,"mimetype":"application/pdf"}');
 pid:=public.vendor_profile('Demo '||label,'12345678','Delhi',null,null,jsonb_build_object(cat::text,jsonb_build_object('Demo','Local')),array[cat],path,'demo.pdf');
 perform set_config('request.jwt.claim.sub','${admin}',true);
 update public.provider_documents set verification_status='verified',reviewed_by='${admin}',reviewed_at=now() where provider_profile_id=pid;
 perform public.process_provider_application(pid,'approve');
 end $$;`);
}

// The interactive demo has a ready-to-assign case. Automated tests create their own.
if (!process.env.REVIEW_OFFSET || process.env.REVIEW_CASE === '1') {
  await db.query(
    "insert into public.cases(case_number,client_profile_id,title,assigned_staff_id,created_by) select 'DEMO-001',$1,'Local review case',id,profile_id from public.admin_staff where profile_id=$2",
    [client, admin],
  );
}

// Only the PostgREST calls used by this scenario. PostgreSQL still enforces the actual RLS and triggers.
const rpc = [
  'submit_care_inquiry',
  'link_care_inquiry',
  'client_journey',
  'manage_care_inquiry',
  'transition_case_status',
  'vendor_view',
  'booking_providers',
  'booking_inbox',
  'booking_message_previews',
  'read_booking_alerts',
  'advance_booking',
  'vendor_operations_page',
  'save_vendor_operation',
  'vendor_response',
  'vendor_read',
  'process_provider_application',
  'grant_provider_role',
  'vendor_profile',
];
const tables = [
  'profiles',
  'user_roles',
  'admin_staff',
  'client_profiles',
  'cases',
  'case_notes',
  'case_activity',
  'case_services',
  'bookings',
  'provider_profiles',
  'provider_categories',
  'provider_review_history',
  'provider_notifications',
  'provider_documents',
  'provider_public_profiles',
  'service_categories',
  'care_inquiries',
];
function ident(name) {
  if (!/^[a-z_]+$/.test(name)) throw Error('Invalid column');
  return '"' + name + '"';
}
async function serve(tx, uid, req, url, body) {
  await tx.exec('set local role authenticated');
  await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [uid]);
  const key = url.pathname.split('/').pop();
  const args = [];
  const bind = (value) => {
    args.push(value);
    return '$' + args.length;
  };
  const query = async (sql) => (await tx.query(sql, args)).rows;
  if (rpc.includes(key) && req.method === 'POST') {
    const named = Object.entries(body).map(
      ([k, v]) =>
        ident(k) +
        '=>' +
        bind(Array.isArray(v) ? v : typeof v === 'object' && v !== null ? JSON.stringify(v) : v),
    );
    return (
      await query('select to_jsonb(public.' + ident(key) + '(' + named.join(',') + ')) as result')
    )[0].result;
  }
  if (!tables.includes(key)) return [];
  const params = url.searchParams;
  let fields =
    key === 'care_inquiries'
      ? 'id,client_profile_id,full_name,email,phone,country,care_for,plan,services,travel_dates,details,status,created_at'
      : 't.*';
  if (key === 'profiles' && params.get('select')?.includes('roles:'))
    fields +=
      ",array(select json_build_object('role',role) from public.user_roles r where r.profile_id=t.id) roles,array(select json_build_object('count',count(*)) from public.cases c where c.client_profile_id=t.id) cases";
  if (key === 'provider_profiles' && params.get('select')?.includes('provider_categories('))
    fields +=
      ',array(select row_to_json(c) from public.provider_categories c where c.provider_profile_id=t.id) provider_categories, array(select row_to_json(d) from public.provider_documents d where d.provider_profile_id=t.id) provider_documents, array(select row_to_json(p) from public.provider_public_profiles p where p.provider_profile_id=t.id) provider_public_profiles';
  if (key === 'bookings')
    fields +=
      ', t.updated_at::text as updated_at, (select row_to_json(r) from public.provider_booking_responses r where r.booking_id=t.id) response';
  const conditions = [];
  for (const [col, value] of params) {
    if (value.startsWith('eq.')) conditions.push('t.' + ident(col) + '=' + bind(value.slice(3)));
    if (value.startsWith('in.('))
      conditions.push(
        't.' + ident(col) + ' in (' + value.slice(4, -1).split(',').map(bind).join(',') + ')',
      );
  }
  const where = conditions.length ? ' where ' + conditions.join(' and ') : '';
  const table = 'public.' + ident(key);
  let rows;
  if (req.method === 'GET') {
    const order = params
      .get('order')
      ?.split(',')
      .map((part) => {
        const [col, dir] = part.split('.');
        return 't.' + ident(col) + (dir === 'desc' ? ' desc' : ' asc');
      })
      .join(',');
    rows = await query(
      'select ' +
        fields +
        ' from ' +
        table +
        ' t' +
        where +
        (order ? ' order by ' + order : '') +
        ' limit ' +
        bind(Number(params.get('limit') || 500)) +
        ' offset ' +
        bind(Number(params.get('offset') || 0)),
    );
  } else if (
    [
      'provider_documents',
      'bookings',
      'case_notes',
      'case_activity',
      'case_services',
      'cases',
    ].includes(key)
  ) {
    const names = Object.keys(body).map(ident),
      values = Object.values(body).map(bind);
    if (req.method === 'POST')
      rows = await query(
        'insert into ' +
          table +
          ' (' +
          names.join(',') +
          ') values (' +
          values.join(',') +
          ') returning *',
      );
    else if (req.method === 'PATCH' && params.has('id') && where)
      rows = await query(
        'update ' +
          table +
          ' t set ' +
          names.map((n, i) => n + '=' + values[i]).join(',') +
          where +
          ' returning *',
      );
  }
  if (!rows) throw Error('Outside the local review scenario');
  return req.headers.accept?.includes('vnd.pgrst.object') ? (rows[0] ?? null) : rows;
}

// Local substitute for Supabase Realtime. PostgreSQL NOTIFY fires after commit.
// Only an invalidation signal travels over the stream. Reads still use RLS.
const streams = new Map();
await db.exec(`
create function private.local_alert_signal() returns trigger language plpgsql as $$
begin
 perform pg_notify('review_alerts',new.recipient_id::text||':'||new.audience||':'||tg_op);
 return new;
end $$;
create trigger local_alert_signal after insert or update on public.booking_alerts
for each row execute function private.local_alert_signal();`);
await db.listen('review_alerts', (payload) => {
  const [id, role, change] = payload.split(':');
  for (const stream of streams.get(id + ':' + role) ?? []) stream.write('data: ' + change + '\n\n');
});
function subscribe(req, res, uid) {
  const audience = new URL(req.url, 'http://127.0.0.1').searchParams.get('audience');
  if (!['client', 'provider', 'agency_admin'].includes(audience)) {
    res.writeHead(400);
    res.end();
    return;
  }
  const key = uid + ':' + audience;
  const group = streams.get(key) ?? new Set();
  streams.set(key, group);
  group.add(res);
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'X-Accel-Buffering': 'no',
  });
  res.write('retry: 1500\n\n');
  const heartbeat = setInterval(() => res.write(': keepalive\n\n'), 15000);
  res.on('close', () => {
    clearInterval(heartbeat);
    group.delete(res);
    if (!group.size) streams.delete(key);
  });
}

for (let [name, uid, port] of [
  ['client', client, 5181],
  ['admin', admin, 5182],
  ['vendor', vendor, 5183],
  ['applicant', applicant, 5184],
  ...demos.map(({ slug, id, port }) => [slug, id, port]),
]) {
  if (process.env.REVIEW_OFFSET) port += Number(process.env.REVIEW_OFFSET);
  const root = new URL('../../' + (uid === admin ? 'admin' : 'frontend') + '/', import.meta.url);
  const { createServer } = await import(new URL('node_modules/vite/dist/node/index.js', root));
  const origin = 'http://127.0.0.1:' + port;
  const session = {
    access_token: 'local-review',
    refresh_token: 'local-review',
    expires_at: Math.floor(Date.now() / 1000) + 86400,
    user: { id: uid, email: name + '@example.invalid', user_metadata: {} },
  };
  const storage = uid === admin ? 'care-and-back-admin-auth' : 'sb-127-auth-token';
  const server = await createServer({
    mode: 'review',
    root: fileURLToPath(root),
    cacheDir: 'node_modules/.vite-review-' + port,
    envFile: false,
    define: {
      'import.meta.env.VITE_LOCAL_BOOKING_EVENTS': JSON.stringify('true'),
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(origin),
      'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': '"local-review"',
    },
    server: { host: '127.0.0.1', port, strictPort: true, cors: false },
    plugins: [
      {
        name: 'isolated-care-review',
        transformIndexHtml() {
          return [
            {
              tag: 'script',
              injectTo: 'head-prepend',
              children:
                'localStorage.setItem(' +
                JSON.stringify(storage) +
                ',' +
                JSON.stringify(JSON.stringify(session)) +
                ')',
            },
            {
              tag: 'div',
              injectTo: 'body',
              attrs: {
                style:
                  'position:fixed;bottom:0;right:0;background:#13222F;color:white;font:11px sans-serif;padding:4px 8px;z-index:99999;pointer-events:none',
              },
              children: 'Local demo / ' + name,
            },
          ];
        },
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (!/^\/(rest|auth|storage)\/v1\//.test(req.url)) return next();
            if (
              req.headers.host !== '127.0.0.1:' + port ||
              (req.headers.origin && req.headers.origin !== origin)
            ) {
              res.writeHead(403);
              res.end();
              return;
            }
            if (req.method === 'GET' && req.url.startsWith('/rest/v1/booking-events?'))
              return subscribe(req, res, uid);
            res.setHeader('Content-Type', 'application/json');
            try {
              const upload = new URL(req.url, origin).pathname.match(
                /^\/storage\/v1\/object\/provider-documents\/(.+)$/,
              );
              if (upload && req.method === 'POST') {
                // Only metadata is kept in the in-memory review database.
                const form = await new Request(origin, {
                  method: 'POST',
                  headers: req.headers,
                  body: req,
                  duplex: 'half',
                }).formData();
                const file = form.get('');
                if (!file?.size || file.size > 10485760) throw Error('Invalid demo credential');
                await db.transaction(async (tx) => {
                  await tx.exec('set local role authenticated');
                  await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [uid]);
                  await tx.query(
                    "insert into storage.objects(bucket_id,name,metadata) values('provider-documents',$1,$2)",
                    [upload[1], JSON.stringify({ size: file.size, mimetype: file.type })],
                  );
                });
                res.end(JSON.stringify({ Key: upload[1] }));
                return;
              }
              let raw = '';
              for await (const chunk of req) raw += chunk;
              const url = new URL(req.url, origin);
              if (!url.pathname.startsWith('/rest/v1/')) throw Error('Local review only');
              const result = await db.transaction((tx) =>
                serve(tx, uid, req, url, JSON.parse(raw || '{}')),
              );
              res.end(JSON.stringify(result ?? null));
            } catch (e) {
              console.error(req.url, e.message);
              res.statusCode = 400;
              res.end(JSON.stringify({ message: e.message, code: e.code }));
            }
          });
        },
      },
    ],
  });
  await server.listen();
  console.log(name, origin);
}

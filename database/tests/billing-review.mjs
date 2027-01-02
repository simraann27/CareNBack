import { fileURLToPath } from 'node:url';
import { billingAction } from './billing-actions.mjs';

// Both local Vite servers share a single volatile PostgreSQL instance.
// The only hosted requests from this middleware are authenticated GETs.
for (const [app,port] of [['admin',5222],['frontend',5221]]) {
  const root=new URL('../../'+app+'/',import.meta.url);
  const { createServer,loadEnv }=await import(new URL('node_modules/vite/dist/node/index.js',root));
  const env=loadEnv('development',fileURLToPath(root),'VITE_SUPABASE_');
  const base=new URL(env.VITE_SUPABASE_URL).origin;
  if (!base.startsWith('https://') || !env.VITE_SUPABASE_PUBLISHABLE_KEY) throw Error('Missing hosted Auth configuration');
  const host='127.0.0.1:'+port;
  const admin=app==='admin';
  const server=await createServer({
    root:fileURLToPath(root),cacheDir:'node_modules/.vite-billing',
    define:{'import.meta.env.VITE_BILLING_REVIEW':'"true"'},
    server:{host:'127.0.0.1',port,strictPort:true,cors:false},
    plugins:[{name:'local-billing',configureServer(vite) {
      vite.middlewares.use(async(req,res,next)=>{
        if(req.url!=='/__billing') return next();
        res.setHeader('Cache-Control','no-store');
        res.setHeader('Content-Type','application/json');
        const fail=(status,message)=>{res.statusCode=status;res.end(JSON.stringify({message}));};
        const authorization=req.headers.authorization;
        if(req.headers.host!==host || req.headers.origin!=='http://'+host || req.method!=='POST'
          || !authorization?.startsWith('Bearer ')) return fail(403,'Sign in to this local portal.');
        try {
          let raw='';
          req.setEncoding('utf8');
          for await(const chunk of req){ raw+=chunk;if(raw.length>32000) return fail(413,'Quote too large.'); }
          const input=JSON.parse(raw);
          const read=async path=>{
            const r=await fetch(base+path,{headers:{authorization,apikey:env.VITE_SUPABASE_PUBLISHABLE_KEY},
              redirect:'error',signal:AbortSignal.timeout(12000)});
            if(!r.ok) throw Error();
            return r.json();
          };
          const {id:uid}=await read('/auth/v1/user');
          if(!uid) throw Error();
          const [profiles,roles,staff]=await Promise.all([
            read('/rest/v1/profiles?select=id&id=eq.'+uid+'&account_status=eq.active'),
            read('/rest/v1/user_roles?select=role&profile_id=eq.'+uid+'&role=eq.'+(admin?'agency_admin':'client')),
            admin?read('/rest/v1/admin_staff?select=profile_id&profile_id=eq.'+uid+'&is_active=eq.true&staff_role=in.(agency_admin,super_admin)'):null,
          ]);
          if(!profiles.length || !roles.length || (admin && !staff.length)) return fail(403,'Active portal access required.');
          let careCase;
          if(input.action==='share' && admin && /^[a-f0-9-]{36}$/i.test(input.caseId)){
            [careCase]=await read('/rest/v1/cases?select=id,case_number,client_profile_id&id=eq.'+input.caseId);
          }
          try {
            const result=await billingAction({uid,admin,careCase},input);
            res.end(JSON.stringify(result,(_,v)=>typeof v==='bigint'?Number(v):v));
          } catch {
            fail(400,'Unable to save or load this review. Refresh and check the case, quote validity and balance.');
          }
        } catch {fail(403,'Could not verify your signed-in account or case. Check your connection and retry.');}
      });
    }}],
  });
  await server.listen();
  console.log('Local billing review http://'+host+(admin?'/quotes':'/portal/client/payments'));
}

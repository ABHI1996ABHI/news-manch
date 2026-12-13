// Evaluates a rules file with the Firebase Rules :test API (no data touched).
// Uses the logged-in Firebase CLI (`firebase login`). Run: node scripts/test-firestore-rules.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const loadCjs=createRequire(import.meta.url);
const here=path.dirname(fileURLToPath(import.meta.url));
const FT=process.env.FIREBASE_TOOLS_LIB||path.join(os.homedir(),".local/lib/node_modules/firebase-tools/lib");
const {requireAuth}=loadCjs(FT+"/requireAuth"); const apiv2=loadCjs(FT+"/apiv2");
const rulesFile=process.argv[2]||path.join(here,"..","firestore.rules");
const P="theunfilttered-staging", DB="news";
const base=`/databases/${DB}/documents`;
const ADMIN="admin@example.test";
const tok=(email,verified)=>({uid:"u1",token:{email,email_verified:verified}});
const existsMock={function:"exists",args:[{exactValue:`${base}/admins/${ADMIN}`}],result:{value:true}};
const existsOther={function:"exists",args:[{anyValue:{}}],result:{value:false}};
const draft={status:"draft"};
const cases=[
 ["unverified admin-email cannot read draft","DENY",{auth:tok(ADMIN,false),path:`${base}/articles/a1`,method:"get",resource:{data:draft}}],
 ["verified admin can read draft","ALLOW",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"get",resource:{data:draft}}],
 ["public cannot read draft","DENY",{path:`${base}/articles/a1`,method:"get",resource:{data:draft}}],
 ["public can read live article","ALLOW",{path:`${base}/articles/a1`,method:"get",resource:{data:{status:"published",publishAtMs:Date.now()-3600e3}}}],
 ["public cannot read scheduled article","DENY",{path:`${base}/articles/a1`,method:"get",resource:{data:{status:"published",publishAtMs:Date.now()+86400e3}}}],
 ["public cannot read published article without publish time","DENY",{path:`${base}/articles/a1`,method:"get",resource:{data:{status:"published"}}}],
 ["verified admin can read scheduled article","ALLOW",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"get",resource:{data:{status:"published",publishAtMs:Date.now()+86400e3}}}],
 ["unverified cannot read own admin doc","DENY",{auth:tok(ADMIN,false),path:`${base}/admins/${ADMIN}`,method:"get"}],
 ["verified can read own admin doc","ALLOW",{auth:tok(ADMIN,true),path:`${base}/admins/${ADMIN}`,method:"get"}],
 ["unverified admin-email cannot delete","DENY",{auth:tok(ADMIN,false),path:`${base}/articles/a1`,method:"delete",resource:{data:draft}}],
 ["verified non-admin cannot delete","DENY",{auth:tok("x@example.test",true),path:`${base}/articles/a1`,method:"delete",resource:{data:draft}}],
 ["public can read author profile","ALLOW",{path:`${base}/authors/jane-doe`,method:"get",resource:{data:{slug:"jane-doe",name:"Jane",role:"",bio:""}}}],
 ["admin can create valid author","ALLOW",{auth:tok(ADMIN,true),path:`${base}/authors/jane-doe`,method:"create",request:{resource:{data:{slug:"jane-doe",name:"Jane Doe",role:"Reporter",bio:"Bio",photoUrl:"https://x.test/a.webp",social:{x:"https://x.com/jane",website:"https://jane.dev"}}}}}],
 ["non-admin cannot create author","DENY",{auth:tok("x@example.test",true),path:`${base}/authors/jane-doe`,method:"create",request:{resource:{data:{slug:"jane-doe",name:"Jane",role:"",bio:""}}}}],
 ["author slug must match doc id","DENY",{auth:tok(ADMIN,true),path:`${base}/authors/jane-doe`,method:"create",request:{resource:{data:{slug:"other",name:"Jane",role:"",bio:""}}}}],
 ["author javascript link rejected","DENY",{auth:tok(ADMIN,true),path:`${base}/authors/jane-doe`,method:"create",request:{resource:{data:{slug:"jane-doe",name:"Jane",role:"",bio:"",social:{website:"javascript:alert(1)"}}}}}],
 ["author unknown field rejected","DENY",{auth:tok(ADMIN,true),path:`${base}/authors/jane-doe`,method:"create",request:{resource:{data:{slug:"jane-doe",name:"Jane",role:"",bio:"",email:"j@x.test"}}}}],
 ["author bad slug rejected","DENY",{auth:tok(ADMIN,true),path:`${base}/authors/Jane_Doe`,method:"create",request:{resource:{data:{slug:"Jane_Doe",name:"Jane",role:"",bio:""}}}}],
 ["nobody can write admins","DENY",{auth:tok(ADMIN,true),path:`${base}/admins/x@example.test`,method:"create",request:{resource:{data:{role:"admin"}}}}],
];
(async()=>{await requireAuth({}); const t=await apiv2.getAccessToken();
 const body={source:{files:[{name:"firestore.rules",content:fs.readFileSync(rulesFile,"utf8")}]},
  testSuite:{testCases:cases.map(([,exp,c])=>({expectation:exp,request:{auth:c.auth||null,path:c.path,method:c.method,time:new Date().toISOString(),...(c.request||{})},resource:c.resource,functionMocks:[existsMock,existsOther]}))}};
 const r=await fetch(`https://firebaserules.googleapis.com/v1/projects/${P}:test`,{method:"POST",headers:{Authorization:`Bearer ${t}`,"x-goog-user-project":P,"content-type":"application/json"},body:JSON.stringify(body)});
 const j=await r.json(); if(!r.ok){console.log("HTTP",r.status,JSON.stringify(j).slice(0,800));process.exit(1)}
 let fail=0; (j.testResults||[]).forEach((x,i)=>{const ok=x.state==="SUCCESS"; if(!ok)fail++; console.log(ok?"PASS":"FAIL",cases[i][0],ok?"":JSON.stringify(x.debugMessages||x.errorPosition||x).slice(0,300));});
 if(j.issues) console.log("ISSUES",JSON.stringify(j.issues).slice(0,500));
 console.log(fail?`${fail} FAILED`:"ALL PASS"); process.exit(fail?1:0);
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});

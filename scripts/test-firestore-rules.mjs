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
// sign-in kinds: "totp" (Google + authenticator), "passkey" (our custom token),
// "google" (first factor only), "forged" (passkey claim on a non-custom sign-in)
const FB={totp:{sign_in_provider:"google.com",sign_in_second_factor:"totp"},passkey:{sign_in_provider:"custom"},google:{sign_in_provider:"google.com"},forged:{sign_in_provider:"google.com"}};
const tok=(email,verified,kind="totp")=>({uid:"u1",token:{email,email_verified:verified,firebase:FB[kind],...(kind==="passkey"||kind==="forged"?{passkey:true}:{})}});
const adminPath=`${base}/admins/${ADMIN}`;
const mocks=(role)=>[
 {function:"exists",args:[{exactValue:adminPath}],result:{value:true}},
 {function:"exists",args:[{anyValue:{}}],result:{value:false}},
 {function:"get",args:[{exactValue:adminPath}],result:{value:{data:role===undefined?{}:{role}}}},
];
const draft={status:"draft"};
const live={status:"published",publishAtMs:Date.now()-3600e3};
const article=(status)=>({id:"a1",slug:"a1",title:"Headline",subtitle:"Sub",excerpt:"",imageCaption:"",category:"business",status,publishedAt:"Dec 1 2026",publishAtMs:Date.now(),content:["x"],contentHtml:"<p>x</p>",author:{id:"author-x",name:"X",role:"",bio:"",avatarInitials:"X"},readingTimeMinutes:1,imageUrl:"https://x.test/a.webp",tags:[]});
// Every optional field set: guards the 1000-expression budget per request.
const heavy=(status)=>({...article(status),seoTitle:"t",seoDescription:"d",summary:"In short: the main facts of the story.",pullQuote:"q",updatedAt:"x",isFeaturedHero:true,isSubHero:false,isBreaking:true,isTrending:false,tags:["a","b"],content:["x","y"],seoKeywords:["a","b"],hashtags:["c","d"],author:{id:"author-x",name:"X",role:"r",bio:"b",avatarInitials:"X",photoUrl:"https://x.test/p.webp"}});
const navDoc=`${base}/settings/navigation`;
const nav=(extra={})=>({main:["politics","business"],more:["world"],hidden:["sports"],updatedAt:"2026-12-19T00:00:00Z",updatedBy:"x@example.test",...extra});
const navCases=[
 ["navigation: anyone can read","ALLOW",{path:navDoc,method:"get",resource:{data:nav()}}],
 ["navigation: owner saves","ALLOW",{auth:tok(ADMIN,true),path:navDoc,method:"update",resource:{data:nav()},request:{resource:{data:nav()}}}],
 ["navigation: editor saves","ALLOW",{role:"editor",auth:tok(ADMIN,true),path:navDoc,method:"create",request:{resource:{data:nav()}}}],
 ["navigation: writer can't save","DENY",{role:"writer",auth:tok(ADMIN,true),path:navDoc,method:"create",request:{resource:{data:nav()}}}],
 ["navigation: needs two-step sign-in","DENY",{auth:tok(ADMIN,true,"google"),path:navDoc,method:"create",request:{resource:{data:nav()}}}],
 ["navigation: signed-out can't save","DENY",{path:navDoc,method:"create",request:{resource:{data:nav()}}}],
 ["navigation: unknown section rejected","DENY",{auth:tok(ADMIN,true),path:navDoc,method:"create",request:{resource:{data:nav({main:["politics","evil"]})}}}],
 ["navigation: extra field rejected","DENY",{auth:tok(ADMIN,true),path:navDoc,method:"create",request:{resource:{data:nav({html:"<script>"})}}}],
 ["navigation: updatedAt must be a time","DENY",{auth:tok(ADMIN,true),path:navDoc,method:"create",request:{resource:{data:nav({updatedAt:42})}}}],
 ["navigation: main must be a list","DENY",{auth:tok(ADMIN,true),path:navDoc,method:"create",request:{resource:{data:nav({main:"politics"})}}}],
];
const cases=[
 ["heavy article: owner create","ALLOW",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:heavy("published")}}}],
 ["heavy article: owner update live story","ALLOW",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"update",resource:{data:heavy("published")},request:{resource:{data:heavy("published")}}}],
 ["heavy article: writer update draft","ALLOW",{role:"writer",auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"update",resource:{data:heavy("draft")},request:{resource:{data:heavy("draft")}}}],
 ["heavy article: legacy 'admin' role update via passkey","ALLOW",{role:"admin",auth:tok(ADMIN,true,"passkey"),path:`${base}/articles/a1`,method:"update",resource:{data:heavy("published")},request:{resource:{data:heavy("draft")}}}],
 ["article id can't change on update","DENY",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"update",resource:{data:article("draft")},request:{resource:{data:{...article("draft"),id:"other"}}}}],
 ["unknown field rejected","DENY",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:{...article("draft"),evil:true}}}}],
 ["bad category rejected","DENY",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:{...article("draft"),category:"spam"}}}}],
 ["javascript image url rejected","DENY",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:{...article("draft"),imageUrl:"javascript:alert(1)"}}}}],
 ["publishAtMs must be a number","DENY",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:{...article("draft"),publishAtMs:"soon"}}}}],
 ["unverified admin-email cannot read draft","DENY",{auth:tok(ADMIN,false),path:`${base}/articles/a1`,method:"get",resource:{data:draft}}],
 ["verified admin can read draft","ALLOW",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"get",resource:{data:draft}}],
 ["public cannot read draft","DENY",{path:`${base}/articles/a1`,method:"get",resource:{data:draft}}],
 ["public can read live article","ALLOW",{path:`${base}/articles/a1`,method:"get",resource:{data:live}}],
 ["public cannot read scheduled article","DENY",{path:`${base}/articles/a1`,method:"get",resource:{data:{status:"published",publishAtMs:Date.now()+86400e3}}}],
 ["public cannot read published article without publish time","DENY",{path:`${base}/articles/a1`,method:"get",resource:{data:{status:"published"}}}],
 ["verified admin can read scheduled article","ALLOW",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"get",resource:{data:{status:"published",publishAtMs:Date.now()+86400e3}}}],
 ["unverified cannot read own admin doc","DENY",{auth:tok(ADMIN,false),path:adminPath,method:"get"}],
 ["verified can read own admin doc","ALLOW",{auth:tok(ADMIN,true),path:adminPath,method:"get"}],
 ["own admin doc readable before 2FA setup","ALLOW",{auth:tok(ADMIN,true,"google"),path:adminPath,method:"get"}],
 ["unverified admin-email cannot delete","DENY",{auth:tok(ADMIN,false),path:`${base}/articles/a1`,method:"delete",resource:{data:draft}}],
 ["verified non-admin cannot delete","DENY",{auth:tok("x@example.test",true),path:`${base}/articles/a1`,method:"delete",resource:{data:draft}}],
 // two-step sign-in
 ["google-only session cannot read drafts","DENY",{auth:tok(ADMIN,true,"google"),path:`${base}/articles/a1`,method:"get",resource:{data:draft}}],
 ["passkey session can read drafts","ALLOW",{auth:tok(ADMIN,true,"passkey"),path:`${base}/articles/a1`,method:"get",resource:{data:draft}}],
 ["passkey claim on google sign-in is not trusted","DENY",{auth:tok(ADMIN,true,"forged"),path:`${base}/articles/a1`,method:"get",resource:{data:draft}}],
 ["google-only session cannot delete","DENY",{auth:tok(ADMIN,true,"google"),path:`${base}/articles/a1`,method:"delete",resource:{data:draft}}],
 // roles
 ["legacy entry without role can delete (owner)","ALLOW",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"delete",resource:{data:draft}}],
 ["legacy role 'admin' can delete (owner)","ALLOW",{role:"admin",auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"delete",resource:{data:draft}}],
 ["legacy role 'admin' can update a live story","ALLOW",{role:"admin",auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"update",resource:{data:article("published")},request:{resource:{data:article("draft")}}}],
 ["editor can delete","ALLOW",{role:"editor",auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"delete",resource:{data:draft}}],
 ["writer cannot delete","DENY",{role:"writer",auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"delete",resource:{data:draft}}],
 ["unknown role treated as writer","DENY",{role:"superuser",auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"delete",resource:{data:draft}}],
 ["writer can create a draft","ALLOW",{role:"writer",auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:article("draft")}}}],
 ["writer cannot publish a new story","DENY",{role:"writer",auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:article("published")}}}],
 ["writer can edit a draft","ALLOW",{role:"writer",auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"update",resource:{data:article("draft")},request:{resource:{data:article("draft")}}}],
 ["writer cannot publish a draft","DENY",{role:"writer",auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"update",resource:{data:article("draft")},request:{resource:{data:article("published")}}}],
 ["writer cannot edit a live story","DENY",{role:"writer",auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"update",resource:{data:article("published")},request:{resource:{data:article("published")}}}],
 ["editor can publish","ALLOW",{role:"editor",auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"update",resource:{data:article("draft")},request:{resource:{data:article("published")}}}],
 ["writer cannot edit author profiles","DENY",{role:"writer",auth:tok(ADMIN,true),path:`${base}/authors/jane-doe`,method:"create",request:{resource:{data:{slug:"jane-doe",name:"Jane",role:"",bio:""}}}}],
 ["article with keywords + hashtags allowed","ALLOW",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:{...article("draft"),seoKeywords:["budget 2027","GST"],hashtags:["Budget2027","बजट"]}}}}],
 ["article with summary allowed","ALLOW",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:{...article("draft"),summary:"About a hundred words on what happened."}}}}],
 ["summary must be text","DENY",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:{...article("draft"),summary:["not","text"]}}}}],
 ["hashtags must be a list","DENY",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:{...article("draft"),hashtags:"#a #b"}}}}],
 // authors
 ["public can read author profile","ALLOW",{path:`${base}/authors/jane-doe`,method:"get",resource:{data:{slug:"jane-doe",name:"Jane",role:"",bio:""}}}],
 ["admin can create valid author","ALLOW",{auth:tok(ADMIN,true),path:`${base}/authors/jane-doe`,method:"create",request:{resource:{data:{slug:"jane-doe",name:"Jane Doe",role:"Reporter",bio:"Bio",photoUrl:"https://x.test/a.webp",social:{x:"https://x.com/jane",website:"https://jane.dev"}}}}}],
 ["non-admin cannot create author","DENY",{auth:tok("x@example.test",true),path:`${base}/authors/jane-doe`,method:"create",request:{resource:{data:{slug:"jane-doe",name:"Jane",role:"",bio:""}}}}],
 ["author slug must match doc id","DENY",{auth:tok(ADMIN,true),path:`${base}/authors/jane-doe`,method:"create",request:{resource:{data:{slug:"other",name:"Jane",role:"",bio:""}}}}],
 ["author javascript link rejected","DENY",{auth:tok(ADMIN,true),path:`${base}/authors/jane-doe`,method:"create",request:{resource:{data:{slug:"jane-doe",name:"Jane",role:"",bio:"",social:{website:"javascript:alert(1)"}}}}}],
 ["author unknown field rejected","DENY",{auth:tok(ADMIN,true),path:`${base}/authors/jane-doe`,method:"create",request:{resource:{data:{slug:"jane-doe",name:"Jane",role:"",bio:"",email:"j@x.test"}}}}],
 ["author bad slug rejected","DENY",{auth:tok(ADMIN,true),path:`${base}/authors/Jane_Doe`,method:"create",request:{resource:{data:{slug:"Jane_Doe",name:"Jane",role:"",bio:""}}}}],
 // server-only data
 ["nobody can write admins","DENY",{auth:tok(ADMIN,true),path:`${base}/admins/x@example.test`,method:"create",request:{resource:{data:{role:"owner"}}}}],
 ["owner cannot promote self from client","DENY",{auth:tok(ADMIN,true),path:adminPath,method:"update",resource:{data:{role:"writer"}},request:{resource:{data:{role:"owner"}}}}],
 ["team cannot read passkeys","DENY",{auth:tok(ADMIN,true),path:`${base}/passkeys/abc`,method:"get",resource:{data:{uid:"u1"}}}],
 ["public cannot add newsletter subscribers directly","DENY",{path:`${base}/subscribers/a@b.test`,method:"create",request:{resource:{data:{email:"a@b.test"}}}}],
 ["team cannot read subscribers from the client","DENY",{auth:tok(ADMIN,true),path:`${base}/subscribers/a@b.test`,method:"get",resource:{data:{email:"a@b.test"}}}],
 ["opinion category accepted","ALLOW",{auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:{...article("draft"),category:"opinion"}}}}],
 ["public cannot read challenges","DENY",{path:`${base}/webauthnChallenges/abc`,method:"get",resource:{data:{}}}],
];
const galDoc=`${base}/galleries/g1`;
const gal=(status,extra={})=>({id:"g1",slug:"diwali-2026",title:"Diwali 2026",description:"Lights across India.",category:"culture",photos:status==="published"||extra.photos?[{url:"https://x.test/a.webp",caption:"Diyas",credit:"Photo: Staff"}]:[],status,publishedAt:"Dec 21 2026",publishAtMs:Date.now()-3600e3,createdAt:"x",updatedAt:"x",...extra});
const galCases=[
 ["gallery: public reads a live one","ALLOW",{path:galDoc,method:"get",resource:{data:gal("published")}}],
 ["gallery: public can't read a draft","DENY",{path:galDoc,method:"get",resource:{data:gal("draft")}}],
 ["gallery: public can't read before its time","DENY",{path:galDoc,method:"get",resource:{data:gal("published",{publishAtMs:Date.now()+86400e3})}}],
 ["gallery: team reads a draft","ALLOW",{role:"writer",auth:tok(ADMIN,true),path:galDoc,method:"get",resource:{data:gal("draft")}}],
 ["gallery: editor publishes","ALLOW",{role:"editor",auth:tok(ADMIN,true),path:galDoc,method:"create",request:{resource:{data:gal("published")}}}],
 ["gallery: owner updates live one","ALLOW",{auth:tok(ADMIN,true,"passkey"),path:galDoc,method:"update",resource:{data:gal("published")},request:{resource:{data:gal("published")}}}],
 ["gallery: writer saves a draft","ALLOW",{role:"writer",auth:tok(ADMIN,true),path:galDoc,method:"create",request:{resource:{data:gal("draft")}}}],
 ["gallery: writer edits a draft","ALLOW",{role:"writer",auth:tok(ADMIN,true),path:galDoc,method:"update",resource:{data:gal("draft")},request:{resource:{data:gal("draft",{photos:[{url:"https://x.test/b.webp",caption:""}]})}}}],
 ["gallery: writer can't publish","DENY",{role:"writer",auth:tok(ADMIN,true),path:galDoc,method:"update",resource:{data:gal("draft")},request:{resource:{data:gal("published")}}}],
 ["gallery: writer can't edit a live one","DENY",{role:"writer",auth:tok(ADMIN,true),path:galDoc,method:"update",resource:{data:gal("published")},request:{resource:{data:gal("draft")}}}],
 ["gallery: writer can't delete","DENY",{role:"writer",auth:tok(ADMIN,true),path:galDoc,method:"delete",resource:{data:gal("draft")}}],
 ["gallery: editor deletes","ALLOW",{role:"editor",auth:tok(ADMIN,true),path:galDoc,method:"delete",resource:{data:gal("published")}}],
 ["gallery: needs two-step sign-in","DENY",{auth:tok(ADMIN,true,"google"),path:galDoc,method:"create",request:{resource:{data:gal("draft")}}}],
 ["gallery: non-team can't write","DENY",{auth:tok("x@example.test",true),path:galDoc,method:"create",request:{resource:{data:gal("draft")}}}],
 ["gallery: signed-out can't write","DENY",{path:galDoc,method:"create",request:{resource:{data:gal("draft")}}}],
 ["gallery: can't publish with no photos","DENY",{auth:tok(ADMIN,true),path:galDoc,method:"create",request:{resource:{data:gal("published",{photos:[]})}}}],
 ["gallery: id must match the document","DENY",{auth:tok(ADMIN,true),path:galDoc,method:"create",request:{resource:{data:gal("draft",{id:"other"})}}}],
 ["gallery: unknown field rejected","DENY",{auth:tok(ADMIN,true),path:galDoc,method:"create",request:{resource:{data:gal("draft",{html:"<script>"})}}}],
 ["gallery: bad address rejected","DENY",{auth:tok(ADMIN,true),path:galDoc,method:"create",request:{resource:{data:gal("draft",{slug:"../admin"})}}}],
 ["gallery: bad section rejected","DENY",{auth:tok(ADMIN,true),path:galDoc,method:"create",request:{resource:{data:gal("draft",{category:"spam"})}}}],
 ["gallery: no section is fine","ALLOW",{auth:tok(ADMIN,true),path:galDoc,method:"create",request:{resource:{data:(g=>{delete g.category;return g})(gal("draft"))}}}],
 ["gallery: too many photos rejected","DENY",{auth:tok(ADMIN,true),path:galDoc,method:"create",request:{resource:{data:gal("published",{photos:Array(101).fill({url:"https://x.test/a.webp",caption:""})})}}}],
 ["gallery: publish date must be text","DENY",{auth:tok(ADMIN,true),path:galDoc,method:"create",request:{resource:{data:gal("draft",{publishedAt:42})}}}],
 ["gallery: publish time must be a number","DENY",{auth:tok(ADMIN,true),path:galDoc,method:"create",request:{resource:{data:gal("draft",{publishAtMs:"now"})}}}],
];
cases.push(...navCases);
const navSec={main:["politics","ipl-2027","link-gallery"],more:["world"],hidden:["sports"],sections:{"ipl-2027":{name:"IPL 2027",description:"All the cricket."}},links:{"link-gallery":{label:"Photos",url:"/gallery"}}};
const menuNav={sections:{"ipl-2027":{name:"IPL 2027",description:""}}};
const customCases=[
 ["menu: custom section + link saved","ALLOW",{auth:tok(ADMIN,true),path:navDoc,method:"update",resource:{data:nav()},request:{resource:{data:nav(navSec)}}}],
 ["menu: list can't use an undefined section","DENY",{auth:tok(ADMIN,true),path:navDoc,method:"update",resource:{data:nav()},request:{resource:{data:nav({...navSec,main:["politics","ghost"]})}}}],
 ["menu: list can't use an undefined link","DENY",{auth:tok(ADMIN,true),path:navDoc,method:"update",resource:{data:nav()},request:{resource:{data:nav({...navSec,main:["link-other"]})}}}],
 ["menu: custom section can't reuse a built-in address","DENY",{auth:tok(ADMIN,true),path:navDoc,method:"update",resource:{data:nav()},request:{resource:{data:nav({...navSec,sections:{politics:{name:"Mine",description:""}}})}}}],
 ["menu: sections must be a map","DENY",{auth:tok(ADMIN,true),path:navDoc,method:"update",resource:{data:nav()},request:{resource:{data:nav({...navSec,sections:["ipl-2027"]})}}}],
 ["menu: too many links rejected","DENY",{auth:tok(ADMIN,true),path:navDoc,method:"update",resource:{data:nav()},request:{resource:{data:nav({main:[],more:[],hidden:[],links:Object.fromEntries(Array.from({length:21},(_,i)=>["link-"+i,{label:"x",url:"/"}]))})}}}],
 ["menu: writer can't add a section","DENY",{role:"writer",auth:tok(ADMIN,true),path:navDoc,method:"update",resource:{data:nav()},request:{resource:{data:nav(navSec)}}}],
 ["article in a custom section","ALLOW",{nav:menuNav,auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:{...article("draft"),category:"ipl-2027"}}}}],
 ["heavy article in a custom section (expression budget)","ALLOW",{nav:menuNav,auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"update",resource:{data:heavy("published")},request:{resource:{data:{...heavy("published"),category:"ipl-2027"}}}}],
 ["article in a section that isn't in the menu","DENY",{nav:menuNav,auth:tok(ADMIN,true),path:`${base}/articles/a1`,method:"create",request:{resource:{data:{...article("draft"),category:"ghost"}}}}],
 ["gallery in a custom section","ALLOW",{nav:menuNav,auth:tok(ADMIN,true),path:galDoc,method:"create",request:{resource:{data:gal("draft",{category:"ipl-2027"})}}}],
 ["gallery in an unknown section","DENY",{nav:menuNav,auth:tok(ADMIN,true),path:galDoc,method:"create",request:{resource:{data:gal("draft",{category:"ghost"})}}}],
];
cases.push(...galCases);
cases.push(...customCases);
(async()=>{await requireAuth({}); const t=await apiv2.getAccessToken();
 const body={source:{files:[{name:"firestore.rules",content:fs.readFileSync(rulesFile,"utf8")}]},
  testSuite:{testCases:cases.map(([,exp,c])=>({expectation:exp,request:{auth:c.auth||null,path:c.path,method:c.method,time:new Date().toISOString(),...(c.request||{})},resource:c.resource,functionMocks:mocks(c.role).concat(c.nav?[{function:"get",args:[{exactValue:navDoc}],result:{value:{data:c.nav}}}]:[])}))}};
 const r=await fetch(`https://firebaserules.googleapis.com/v1/projects/${P}:test`,{method:"POST",headers:{Authorization:`Bearer ${t}`,"x-goog-user-project":P,"content-type":"application/json"},body:JSON.stringify(body)});
 const j=await r.json(); if(!r.ok){console.log("HTTP",r.status,JSON.stringify(j).slice(0,800));process.exit(1)}
 let fail=0; (j.testResults||[]).forEach((x,i)=>{const ok=x.state==="SUCCESS"; if(!ok)fail++; console.log(ok?"PASS":"FAIL",cases[i][0],ok?"":JSON.stringify(x.debugMessages||x.errorPosition||x).slice(0,process.env.FULL?5000:300));});
 if(j.issues) console.log("ISSUES",JSON.stringify(j.issues).slice(0,500));
 console.log(fail?`${fail} FAILED`:"ALL PASS"); process.exit(fail?1:0);
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});

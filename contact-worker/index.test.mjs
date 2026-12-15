import test from "node:test";
import assert from "node:assert/strict";
import {createHandler} from "./index.mjs";

const hostname = "volunteer.example.org";
const url = "https://" + hostname + "/";
const email = "crew@example.org";
const env = {CONTACT_HOSTNAME: hostname, CONTACT_EMAIL: email, TURNSTILE_SITE_KEY:"widget", TURNSTILE_SECRET:"secret", REVEAL_LIMITER:{limit:async()=>({success:true})}};
const post = (body = "cf-turnstile-response=token", origin = new URL(url).origin) => new Request(url,{method:"POST",headers:{Origin:origin,"CF-Connecting-IP":"192.0.2.1","Content-Type":"application/x-www-form-urlencoded"},body});
const accepted = {success:true,hostname,action:"weltcup-contact"};
const result = data => async () => Response.json(data);

test("GET never sends contact or secret", async () => {
  const res = await createHandler()(new Request(url), env);
  assert.equal(res.status,200);
  const html = await res.text();
  assert.match(html,/cf-turnstile/);
  assert.ok(!html.includes(email));
  assert.ok(!html.includes(env.TURNSTILE_SECRET));
});

test("valid hostname and action reveal only the contact and never cache it", async () => {
  const req = post();
  const res = await createHandler(async (target, init) => {
    assert.equal(target,"https://challenges.cloudflare.com/turnstile/v0/siteverify");
    assert.deepEqual(JSON.parse(init.body),{secret:"secret",response:"token",remoteip:"192.0.2.1"});
    return Response.json(accepted);
  })(req,env);
  assert.equal(res.status,200);
  assert.equal(res.headers.get("Cache-Control"),"no-store");
  assert.ok((await res.text()).includes("mailto:"+email));
});

test("failed, misplaced and replayed provider responses disclose nothing", async () => {
  for (const data of [{success:false},{success:false,"error-codes":["timeout-or-duplicate"]},{...accepted,hostname:"not-ours.example"},{...accepted,action:"not-ours"}]) {
    const res=await createHandler(result(data))(post(),env);
    assert.equal(res.status,403);
    assert.ok(!(await res.text()).includes(email));
  }
});

test("missing token, foreign origin, oversized input, rate limit and missing secret fail closed",async()=>{
  const handler=createHandler(async()=>assert.fail("unexpected verification"));
  for (const [req, config, status] of [[post(""),env,400],[post(undefined,"https://other.example"),env,403],[post("x".repeat(4999)),env,413],[post(),{...env,REVEAL_LIMITER:{limit:async()=>({success:false})}},429],[post(),{...env,TURNSTILE_SECRET:""},503]]) {
    const res=await handler(req,config);
    assert.equal(res.status,status);
    assert.ok(!(await res.text()).includes(email));
  }
});

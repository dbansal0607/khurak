import test from "node:test";
import assert from "node:assert/strict";
import { extractLocal } from "../lib/local-extraction";
import { issuesFor, hasIdentityConflict } from "../lib/domain";
import { requestError } from "../lib/ui-copy";
import { AppError } from "../lib/errors";

test("natural clauses preserve literal package identity, evening and missing quantities",()=>{
  for (const text of ["Dolo 650 in the morning and Pentos X 45 in the evening.", "Dolo 650 subah, Pentos X 45 shaam."]) {
    const e=extractLocal(text);
    assert.deepEqual(e.rows.map(r=>r.name),["Dolo 650","Pentos X 45"]);
    assert.deepEqual(e.rows.map(r=>r.occurrences[0].when),["morning","evening"]);
    assert.ok(e.rows.every(r=>!r.strength && !r.food && !r.occurrences[0].amount && !r.occurrences[0].unit));
    assert.ok(hasIdentityConflict(e.evidence[1]));
  }
  const b=extractLocal("Telma 40 raat ko khane ke baad aur Shelcal subah.");
  assert.deepEqual(b.rows.map(r=>[r.name,r.food,r.occurrences[0].when]),[["Telma 40","after_food","night"],["Shelcal","","morning"]]);
  const c=extractLocal("Pan 40 in the morning after food, no, before food.");
  assert.equal(c.rows[0].food,"before_food");
  assert.ok(c.evidence[0].corrections.length);
  const d=extractLocal("सुबह डोलो और रात को टेल्मा।");
  assert.deepEqual(d.rows.map(r=>[r.name,r.occurrences[0].when]),[["डोलो","morning"],["टेल्मा","night"]]);
  const e=extractLocal("Give that other medicine later.");
  assert.equal(e.rows.length,0);
  assert.ok(issuesFor(e,{rows:[],sharePhone:false,pharmacistPhone:""}).length);
});
test("422 clarification containing 'separate' is distinct from a real timed 429 and storage failure",()=>{
  assert.match(requestError("en",new AppError(422,"LOCAL_CLARIFY","Use a separate line.")),/clarification/);
  assert.match(requestError("en",new AppError(429,"RATE_LIMIT","",27)),/27 seconds/);
  assert.match(requestError("en",new AppError(503,"STORAGE_UNAVAILABLE","")),/Storage/);
  assert.match(requestError("en",new AppError(403,"ORIGIN","")),/configured Khurak address/);
});
test("evening clock phrases resolve evening hours while rejecting morning/afternoon contradictions",()=>{
  assert.deepEqual(extractLocal("Dolo one tablet in the evening at 7 pm").rows[0].occurrences,[{when:"clock",time:"19:00",amount:"1",unit:"tablet"}]);
  assert.deepEqual(extractLocal("Zedara shaam 7 baje ek goli").rows[0].occurrences,[{when:"clock",time:"19:00",amount:"1",unit:"tablet"}]);
  for(const bad of ["Dolo one tablet in the evening at 8 am","Dolo one tablet in the evening at 1 pm","Dolo one tablet in the evening at 08:00"])
    assert.throws(()=>extractLocal(bad),/clarification/);
});
test("whitespace-only review reason does not satisfy correction confirmation",()=>{
  const e=extractLocal("Pan 40 in the morning after food, no, before food.");
  const r={rows:e.rows.map(row=>({...row,matched:true,reason:"   "})),pharmacistPhone:"",sharePhone:false};
  assert.ok(issuesFor(e,r).some(issue=>/Record what you confirmed/.test(issue.message)));
});

import test from "node:test";
import assert from "node:assert/strict";
import { extractLocal } from "../lib/local-extraction";
import { issuesFor, makeCard } from "../lib/domain";

test("custom English name, literal strength and independently scheduled amounts", () => {
  const result = extractLocal("Take one tablet of Zedara 2 mg at 08:05, and half a tablet at 8:35 pm after food for five days.");
  const row = result.rows[0];
  assert.equal(result.mode, "local");
  assert.equal(row.name, "Zedara");
  assert.equal(row.strength, "2 mg");
  assert.equal(row.days,"5");
  assert.equal(row.food,"after_food");
  assert.deepEqual(row.occurrences, [
    {when:"clock",time:"08:05",amount:"1",unit:"tablet"},
    {when:"clock",time:"20:35",amount:"1/2",unit:"tablet"},
  ]);
  const card=makeCard({rows:[row],pharmacistPhone:"",sharePhone:false}, result.mode, 0);
  assert.equal(card.medicines.length,1);
  assert.deepEqual(card.medicines[0].instructions.map(d=>d.time),["08:05","20:35"]);
});
test("Roman Hindi and Devanagari keep the exact package spelling", () => {
  const result=extractLocal("Zedara subah ek goli khaali pet aur raat aadhi goli. काविरा २५ मिलीग्राम दोपहर में एक गोली खाने के बाद सात दिन।","hi");
  assert.deepEqual(result.rows.map(r=>r.name),["Zedara","काविरा"]);
  assert.equal(result.rows[1].strength,"२५ मिलीग्राम");
  assert.equal(result.rows[1].days,"7");
  assert.equal(result.rows[1].food,"after_food");
  assert.equal(result.rows[0].occurrences[1].amount,"1/2");
  assert.equal(result.rows[0].occurrences[1].when,"night");
});
test("duration and food corrections preserve the source and require review", () => {
  const result=extractLocal("Thyronorm subah khaali pet, Telma raat ko, Dolo teen din, nahi paanch din.");
  assert.deepEqual(result.rows.map(r=>r.name),["Thyronorm","Telma","Dolo"]);
  assert.equal(result.rows[2].days,"5");
  assert.match(result.evidence[2].quote,/teen din, nahi paanch din/);
  assert.match(result.evidence[2].corrections[0],/3 to 5/);
  assert.equal(result.rows[2].occurrences[0].when,"");
  const food=extractLocal("Pan 40 सुबह खाने के बाद, नहीं खाली पेट।");
  assert.equal(food.rows[0].name,"Pan 40");
  assert.equal(food.rows[0].strength,"");
  assert.equal(food.rows[0].food,"empty_stomach");
  assert.equal(food.evidence[0].corrections.length,1);
});
test("daily frequency carries the explicit count without implied clinical times", () => {
  for(const phrase of ["twice daily","two times a day","din mein do baar","दिन में दो बार"]) {
    const result=extractLocal("Zenara 1 capsule "+phrase);
    assert.deepEqual(result.rows[0].occurrences,Array(2).fill({when:"",time:"",amount:"1",unit:"capsule"}));
    assert.match(result.evidence[0].warnings.join(" "),/frequency: 2/i);
    const issues=issuesFor(result,{rows:result.rows.map(r=>({...r,matched:true,reason:"Checked source"})),pharmacistPhone:"",sharePhone:false});
    assert.ok(issues.some(i=>/time/i.test(i.message)));
  }
  assert.equal(extractLocal("Zenara ek goli din mein teen baar").rows[0].occurrences.length,3);
  assert.equal(extractLocal("Zenara one capsule once daily").rows[0].occurrences[0].when,"");
});
test("incomplete input and ambiguous hours remain unresolved", () => {
  for(const text of ["Subah wali woh goli.","सुबह वाली वो गोली।","I have a headache in the morning.","Please drink water at night."]) {
    assert.equal(extractLocal(text).rows.length,0);
  }
  const result=extractLocal("Zenara one tablet at eight baje");
  assert.equal(result.rows[0].occurrences[0].time,"");
  assert.equal(result.rows[0].occurrences[0].when,"clock");
  assert.equal(extractLocal("Zenara one capsule as needed").rows[0].condition,"");
});
test("negation, conflicting doses, unsupported clauses and overflow cannot silently publish", () => {
  for(const text of [
    "Zedara one tablet at night, skip every other day.",
    "Zedara one tablet at night but stop if dizzy.",
    "Zedara one to two tablets in the morning.",
    "Zedara one tablet at 24:00.",
    "Zedara one tablet at night for three days for five days.",
    "Zedara one tablet in morning and evening; not on weekends.",
    Array.from({length:7},(_,n)=>"Medicine Demo "+(n+1)+" one tablet in the morning").join("; "),
  ]) assert.throws(()=>extractLocal(text),/clarif/i,text);
});
test("contradictory clock qualifiers and additional instructions in an identity conflict require clarification",()=>{
  for (const input of ["Zedara night at 8 am one tablet", "Zedara one tablet nightly, prescription says stop if dizzy"])
    assert.throws(()=>extractLocal(input),/clarification/);
  const extraction=extractLocal("Moxy kind CV, doctor ne Augmentin likha hai.","hinglish");
  assert.equal(extraction.evidence[0].identityConflict,true);
  assert.ok(issuesFor(extraction,{rows:extraction.rows,pharmacistPhone:"",sharePhone:false}).some(i=>i.message.includes("identity conflict")));
});

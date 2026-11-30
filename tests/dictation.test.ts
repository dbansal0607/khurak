import test from "node:test";
import assert from "node:assert/strict";
import { DictationResults } from "../lib/dictation";

const phrase = (text: string, isFinal: boolean) => ({ isFinal, 0: { transcript: text } });
test("only finalized segments enter the field; cumulative interim revisions never duplicate words", () => {
  const session = new DictationResults();
  assert.deepEqual(session.read([phrase("Dolo",false)]), {final:"",interim:"Dolo"});
  assert.deepEqual(session.read([phrase("Dolo 650",true),phrase("in the",false)]),{final:"Dolo 650",interim:"in the"});
  assert.deepEqual(session.read([phrase("Dolo 650",true),phrase("in the morning",false)]),{final:"",interim:"in the morning"});
  assert.deepEqual(session.read([phrase("Dolo 650",true),phrase("in the morning",true),phrase("and Pentos X 45",true)]),{final:"in the morning and Pentos X 45",interim:""});
  assert.deepEqual(session.read([phrase("Dolo 650",true),phrase("in the morning",true),phrase("and Pentos X 45",true)]),{final:"",interim:""});
});

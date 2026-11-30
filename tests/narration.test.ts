import test from "node:test";
import assert from "node:assert/strict";
import { NarrationController, speechChunks, type AudioState } from "../lib/narration";
import type { Language } from "../lib/language";

function browser() {
  const engine = Object.assign(new EventTarget(), {
    voices: [{lang:"en-IN",localService:true}] as SpeechSynthesisVoice[],
    queue: [] as SpeechSynthesisUtterance[],
    cancels: 0, paused:false,
    cancel(){this.cancels++;}, pause(){this.paused=true;}, resume(){this.paused=false;},
    getVoices(){return this.voices;},
    speak(u:SpeechSynthesisUtterance){this.queue.push(u);},
  });
  const controller = new NarrationController(()=>({
    synth: engine as unknown as SpeechSynthesis,
    makeUtterance:text=>({text} as SpeechSynthesisUtterance),
  }));
  return {engine,controller};
}
const evt = {} as SpeechSynthesisEvent;

test("only the active narration owner controls speech; idle starts avoid cancel, stale end cannot advance the replacement", () => {
  const {engine,controller} = browser();
  const first=Symbol(), second=Symbol();
  const states: AudioState[]=[];
  controller.speak(first, ["A","B"],"en",s=>states.push(s));
  assert.equal(engine.cancels,0);
  const a=engine.queue[0]; a.onstart!.call(a,evt);
  const stale=a.onend!.bind(a);
  controller.pause(first); assert.equal(states.at(-1)?.phase,"paused");
  controller.resume(first); assert.equal(states.at(-1)?.phase,"playing");
  controller.speak(second,["C"],"en",s=>states.push(s));
  assert.equal(engine.cancels,1);
  stale(evt);
  controller.stop(first,false);
  assert.deepEqual(engine.queue.map(u=>u.text),["A","C"]);
  const c=engine.queue[1];
  c.onend!.call(c,evt);
  assert.equal(states.at(-1)?.phase,"idle");
  assert.equal(engine.cancels,1);
});
test("waits for a matching voice across partial events and tears down a cancelled wait",t=>{
  t.mock.timers.enable({apis:["setTimeout"]});
  for (const language of ["hi","hinglish","en"] as Language[]) {
    const {engine,controller} = browser();
    const owner=Symbol(), states:AudioState[]=[];
    engine.voices=[{lang:"fr-FR"} as SpeechSynthesisVoice];
    controller.speak(owner,["Verified"],language,s=>states.push(s));
    engine.dispatchEvent(new Event("voiceschanged"));
    assert.equal(engine.queue.length,0);
    engine.voices.push({lang:language==="en"?"en-IN":"hi-IN"} as SpeechSynthesisVoice);
    engine.dispatchEvent(new Event("voiceschanged"));
    assert.equal(engine.queue[0].lang,language==="en"?"en-IN":"hi-IN");
    controller.stop(owner);
    engine.voices=[];
    controller.speak(owner,["Should never play"],language,s=>states.push(s));
    controller.stop(owner);
    engine.dispatchEvent(new Event("voiceschanged"));
    t.mock.timers.tick(2000);
    assert.equal(engine.queue.length,1);
    assert.equal(states.at(-1)?.phase,"idle");
  }
});
test("voice and start watchdogs report distinct errors and long instructions retain every token", t=>{
  t.mock.timers.enable({apis:["setTimeout"]});
  const {engine,controller}=browser();
  const owner=Symbol(), states:AudioState[]=[];
  controller.speak(owner,["Example"],"hi",s=>states.push(s));
  t.mock.timers.tick(1900);
  assert.deepEqual(states.at(-1),{phase:"error",problem:"missingVoice"});
  controller.speak(owner,["Example"],"en",s=>states.push(s));
  t.mock.timers.tick(9000);
  assert.deepEqual(states.at(-1),{phase:"error",problem:"startTimeout"});
  assert.equal(engine.cancels,1);
  const line="Demo A 2.5 mg. 08:30 baje 1/2 goli। ".repeat(16).trim();
  const chunks=speechChunks([line]);
  assert.ok(chunks.length>1);
  assert.ok(chunks.every(c=>c.length<=220));
  assert.equal(chunks.join(" "),line);
});
test("cloud transport, invalid format and synthesis failures are different recoverable states", async t=>{
  const {controller}=browser(), owner=Symbol(), states:AudioState[]=[];
  const mock=t.mock.method(globalThis,"fetch");
  const dose={token:"fictional",number:1,occurrence:0};
  for(const [response,problem] of [
    [Response.json({error:{code:"AUDIO_INVALID"}},{status:502}),"cloudFormat"],
    [Response.json({error:{code:"AUDIO_UNAVAILABLE"}},{status:503}),"cloudProvider"],
    [Response.json({error:{code:"AUDIO_DELIVERY"}},{status:503}),"cloudDelivery"],
    [Response.json({error:{code:"RATE_LIMIT"}},{status:429}),"cloudQuota"],
  ] as const) {
    mock.mock.mockImplementation(async()=>response);
    await controller.cloud(owner,dose,s=>states.push(s));
    assert.deepEqual(states.at(-1),{phase:"error",problem});
  }
});

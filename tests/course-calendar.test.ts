import test from "node:test";
import assert from "node:assert/strict";
import { calendarWeeks, courseCalendarDay, isCourseDate, trackerRows, trackingPeriods } from "../lib/course-calendar";
import type { PatientMedicine } from "../lib/domain";

test("paper horizons keep actual Gregorian dates across leap days and weekly page breaks", () => {
  for (const period of trackingPeriods) {
    const weeks = calendarWeeks("2028-02-27", period);
    const dates = weeks.flat();
    assert.equal(weeks.length, Math.ceil(period / 7));
    assert.equal(dates.length, period);
    assert.equal(dates[0].date, "2028-02-27");
    assert.equal(dates[2].date, "2028-02-29");
    assert.equal(dates.at(-1)?.day, period);
    assert.equal(new Set(dates.map(d => d.date)).size, period);
    assert.ok(weeks.every(week => week.length <= 7));
  }
  assert.equal(calendarWeeks("2026-12-31", 3)[0][1].date, "2027-01-01");
  assert.equal(courseCalendarDay("2026-03-09") - courseCalendarDay("2026-03-08"), 1);
  for (const invalid of ["", "2026-02-29", "2026-11-31", "26-01-01", "2026-1-01", "2026-01-01T00:00Z"]) {
    assert.equal(isCourseDate(invalid), false);
    assert.deepEqual(calendarWeeks(invalid, 7), []);
  }
});

test("separate rows retain individual doses, course ends, PRN and unknown durations", () => {
  const base: PatientMedicine = {number:1, name:"Test A", strength:"", days:"3", instructions:[
    {section:"morning", time:"", text:"1 tablet"}, {section:"clock", time:"20:30", text:"1/2 tablet"}
  ]};
  const rows = trackerRows([base, {...base,number:2,days:"7",instructions:[base.instructions[0]]},
    {...base,number:3,days:"",instructions:[base.instructions[1]]},
    {...base,number:4,days:"5",instructions:[{section:"prn",time:"",text:"When needed, within the verified limit"}]}
  ]);
  const dates = calendarWeeks("2026-11-30", 7).flat();
  assert.deepEqual(rows.timed.map(r=>[r.medicine.number,r.dose.section,dates.filter(d=>d.day<=r.days).length]),[[1,"morning",3],[1,"clock",3],[2,"morning",7]]);
  assert.equal(rows.unspecified[0].medicine.number,3);
  assert.equal(rows.asNeeded[0].medicine.number,4);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {serviceSummary,serviceCategory,committeeAppointments,paperReviews,serviceWorkload} from '../site/service.mjs';
import {renderSessionChairing} from '../site/session-chair.mjs';
import {researchServicePage,home,aboutPage,paperRow} from '../site/templates.mjs';
import {renderCvService} from '../site/cv-service.mjs';
const d=JSON.parse(fs.readFileSync(new URL('../content/portfolio.json',import.meta.url)));d.assets={css:'/assets/site.css',js:'/assets/site.js'};
const role=d.service.find(r=>r.role==='Session chair');

test('two completed sessions and seven program presentations stay separate from manuscripts, papers and committee appointments',()=>{
  assert.equal(role.status,'Completed');assert.equal(role.date,'2026-12-16');
  assert.equal(serviceCategory(role),'sessions');assert.equal(role.sessions.length,2);
  assert.equal(role.sessions.reduce((n,s)=>n+s.papers.length,0),7);
  assert.deepEqual(role.sessions.map(s=>s.papers.map(p=>p.id)),[['BigD876','BigD405','BigD894','BigD1098'],['BigD488','BigD550','BigD335']]);
  assert.equal(serviceSummary(d.service).manuscriptReviewCount,77);
  assert.equal(serviceSummary(d.service).areaChairSubmissionCount,5);
  assert.equal(serviceSummary(d.service).roles,32);
  assert.ok(!committeeAppointments(d.service).includes(role));assert.ok(!paperReviews(d.service).includes(role));
  assert.equal(serviceWorkload(role),'2 sessions · 7 presentations');
  assert.equal(d.papers.filter(p=>p.status==='Published'||p.status==='Accepted').length,11);
});

test('completed session chairing and the program link render across the site and CV',()=>{
  const servicePage = researchServicePage(d);
  for(const html of [servicePage,renderCvService(d.service)]){
    assert.match(html,/Session chair · 16 December 2026 · MST/);assert.match(html,/moderated the discussion/);
    assert.match(html,/Language Models, Agents and Retrieval 4/);assert.match(html,/Data Management and Infrastructure 4/);
    assert.match(html,/Official conference program/);assert.equal((html.match(/data-service-id="ieee-bigdata-2026-session-chair"/g)||[]).length,1);
  }
  assert.match(servicePage,/id="chair-roles"/);
  assert.equal((servicePage.match(/data-service-id="groundlm-2026-area-chair"/g) || []).length, 1);
  for(const html of [home(d),aboutPage(d)]){
    assert.match(html,/href="\/research-service\/#chair-roles"[^>]*>View both chair roles/);
    const chairPreview = html.match(/<ul class="service-list chair-role-list">(.*?)<\/ul>/s)?.[1];
    assert.match(chairPreview,/data-service-id="ieee-bigdata-2026-session-chair" data-service-status="Completed"/);
    assert.match(chairPreview,/2 sessions · 7 presentations/);
    assert.match(chairPreview,/data-service-id="groundlm-2026-area-chair"/);
    assert.match(chairPreview,/5 submissions/);
    assert.equal((html.match(/data-service-id="groundlm-2026-area-chair"/g) || []).length, 1);
    assert.doesNotMatch(html,/href="https:\/\/www\.guptasachinn\.com\/activities\/groundlm-2026-area-chair"/);
  }
  const full=renderSessionChairing([role]);for(const s of role.sessions)for(const p of s.papers)assert.ok(full.includes(p.title));
});

test('ScamShield is the display name and the official bibliographic title is preserved',()=>{
  const p=d.papers.find(p=>p.id==='financial-sms');assert.equal(p.short,'ScamShield');assert.equal(p.projectName,'ScamShield');
  const html=paperRow(p);assert.match(html,/ScamShield/);assert.match(html,/data-search="[^"]*scamshield/);assert.ok(html.includes(p.title));
  assert.doesNotMatch(JSON.stringify(d),/ScamShield\s*\/\s*SMS audit/i);
});

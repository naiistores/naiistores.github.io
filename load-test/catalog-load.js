// Virtual load test (k6): about 100 visitors at the same time open the catalogue and its 400 px photos.
// Run:  k6 run -e API=https://script.google.com/macros/s/XXXX/exec load-test/catalog-load.js
// Send the summary printed at the end back for reading.
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    visitors: { executor: 'ramping-vus', startVUs: 0, stages: [
      { duration: '1m', target: 100 },   // 100 visitors arrive within a minute
      { duration: '7m', target: 100 },   // they keep browsing
      { duration: '1m', target: 0 } ] }
  },
  thresholds: { 'http_req_failed{kind:catalog}': ['rate<0.02'], 'http_req_duration{kind:catalog}': ['p(95)<6000'] }
};

const API = __ENV.API;

export default function () {
  const r = http.get(API + '?a=catalog', { tags: { kind: 'catalog' }, timeout: '30s' });
  const ok = check(r, { 'catalogue loaded': (x) => x.status === 200 && x.body && x.body.indexOf('"ok":true') >= 0 });
  if (ok) {
    let d = {};
    try { d = JSON.parse(r.body); } catch (e) { }
    const p = (d.p || []).slice(0, 12); // the photos a visitor sees first in a category
    const reqs = p.filter((x) => x[7]).map((x) => ['GET', 'https://lh3.googleusercontent.com/d/' + x[7] + '=s400', null, { tags: { kind: 'photo' }, timeout: '30s' }]);
    if (reqs.length) {
      const res = http.batch(reqs);
      check(res, { 'photos loaded': (all) => all.every((x) => x.status === 200) });
    }
  }
  sleep(20 + Math.random() * 40); // a visitor browses for a while before the next visit
}

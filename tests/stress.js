import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 10 }, // เพิ่มเป็น 10 คน (วันปกติ)
    { duration: '1m', target: 10 },  // คงไว้
    { duration: '30s', target: 20 }, // เพิ่มเป็น 20 คน
    { duration: '1m', target: 20 },  // คงไว้
    { duration: '30s', target: 30 }, // เพิ่มเป็น 30 คน
    { duration: '1m', target: 30 },  // คงไว้
    { duration: '30s', target: 0 },  // ลดจนหมด
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1000'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  const res = http.get('https://quickpizza.grafana.com/');
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);
}
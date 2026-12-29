import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 10 }, // ค่อยๆ เพิ่มจนถึง 10 คน
    { duration: '2m', target: 10 },  // คงไว้ 10 คน
    { duration: '30s', target: 0 },  // ค่อยๆ ลดจนหมด
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],    // พังต้องน้อยกว่า 1%
    http_req_duration: ['p(95)<1000'], // 95% ต้องเร็วกว่า 1 วินาที
    checks: ['rate>0.99'],             // check ต้องผ่านมากกว่า 99%
  },
};

export default function () {
  const res = http.get('https://quickpizza.grafana.com/');
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);
}
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 1,          // ผู้ใช้ 1 คน
  duration: '10s', // รัน 10 วินาที
  thresholds: {
    http_req_failed: ['rate<0.01'],    // request พังต้องน้อยกว่า 1%
    http_req_duration: ['p(95)<1000'], // 95% ต้องเร็วกว่า 1 วินาที
  },
};

export default function () {
  const res = http.get('https://quickpizza.grafana.com/');
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1); // พัก 1 วิ เหมือนคนจริง
}
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 10 }, // เพิ่มเป็น 10 คน (วันปกติ)
    { duration: '1m', target: 10 },  // คงไว้ ดูค่าก่อนพุ่ง
    { duration: '5s', target: 30 },  // พุ่งเป็น 30 คนใน 5 วิ
    { duration: '1m', target: 30 },  // คงไว้
    { duration: '5s', target: 10 },  // ลดกลับเหลือ 10 คน
    { duration: '1m', target: 10 },  // คงไว้ ดูว่าฟื้นตัวไหม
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
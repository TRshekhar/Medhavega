import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = "https://medhavega.onrender.com/health";
const API_PATH = "/health";

export const options = {
    stages: [
        { duration: '1m', target: 50 },
        { duration: '2m', target: 100 },
        { duration: '2m', target: 250 },
        { duration: '2m', target: 500 },
        { duration: '3m', target: 1000 },
        { duration: '3m', target: 1500 },
        { duration: '3m', target: 2000 },
        { duration: '1m', target: 0 },
    ],

    thresholds: {
        http_req_duration: [{
            threshold: 'p(95)<500',
            abortOnFail: true,
            delayAbortEval: '30s'
        }],

        http_req_failed: [{
            threshold: 'rate<0.01',
            abortOnFail: true,
            delayAbortEval: '30s'
        }],
    },
};

export default function () {
    const response = http.get(
        `${BASE_URL}${API_PATH}`
    );

    check(response, {
        'Status is 200': (r) => r.status === 200,
        'Response below 500ms': (r) => r.timings.duration < 500,
    });

    sleep(1);
}
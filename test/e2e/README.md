# End-to-end tests

`npm run test:e2e` starts `docker-compose.e2e.yml` (PostgreSQL, Redis, ClamAV, migrations, the API on
`http://localhost:5050`) and runs `file-lifecycle.e2e.test.js` against it. Tear down with `npm run test:e2e:down`.

To run against another deployment: `TEST_API_URL=https://staging.example.com node --test test/e2e/file-lifecycle.e2e.test.js`
(use throw-away test accounts only; set `E2E_MALWARE_SCAN=true` only if that deployment scans uploads).

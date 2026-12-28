# OCPP auto simulator
```bash
npm install
npm run sim                              # backend localhost:8080, charger SIM001, auto sessions
npm run sim -- --count 5                 # 5 chargers
npm run sim -- --manual                  # test panel's Remote Start / Stop / Reset buttons
npm run sim -- --key MYKEY               # when server has OCPP_AUTH_KEY
npm run sim -- --url wss://domain/ocpp   # deployed server
npm run sim -- --help
```
No backend? `npm run sim:mock` starts a fake server on :9000, then
`npm run sim -- --url ws://localhost:9000/ocpp`.

# How to run ClaimCheck

Everything here is free and runs on your own computer.

## What you need

- [Node.js](https://nodejs.org) 22.12 or newer
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), open and running. It runs the database.

## Windows, the easy way

Double-click `run.bat`. The first run downloads the packages, so give it a few minutes. Your browser then opens http://localhost:4100.

Close the black window to stop the app.

## Any system, from a terminal

```
git clone https://github.com/vrajSpatel/ClaimCheck.git
cd ClaimCheck
npm install
npm run setup
npm start
```

Then open http://localhost:4100. `npm run setup` creates `server/.env`, starts the database and adds the sample data. Next time you only need `npm run setup` and `npm start`.

## Signing in

Click a name under "Demo accounts" and press Sign in. The password is `password123` for everyone.

| Name | Role | Try this |
|---|---|---|
| Aisha | Employee | Create a claim and submit it |
| Nadia | Manager | Approve or return Aisha's claim |
| Grace | Finance | Approve it again, run the export |
| Daniel | Finance | Give the second approval on a claim over $2,000 |
| Tom | Admin | Change a policy rule |

## Working on the code

Run these in two terminals, then open http://localhost:5173. Pages update as you edit.

```
npm run dev:server
npm run dev:client
```

## Tests

The database must be running (`npm run setup`). The tests use their own databases, so your data is safe.

```
npm test
npm run lint
```

## Starting over or freeing space

| To do this | Run this |
|---|---|
| Stop the database, keep the data | `docker compose down` |
| Delete the database and its data | `docker compose down -v` |
| Remove the downloaded packages | Delete the `node_modules` folder |

`run.bat` or `npm install` brings the packages back.

## Problems

| Message | Fix |
|---|---|
| Docker is not running | Open Docker Desktop and wait until it says it is running |
| Port 5433 is already allocated | Another program uses that port. Change `5433` in `docker-compose.yml` and `server/.env` |
| Address already in use :4100 | ClaimCheck is already open in another window, or change `PORT` in `server/.env` |

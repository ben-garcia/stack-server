# Stack

> React/Redux on the client and Node/Express/PostgreSQL API on the server.

This repo will hold the front-end code for stack which is a minuature slack clone using React/Redux in Typescript.

- server code is [here](https://github.com/ben-garcia/stack-server)

## Features

- Create workspaces
- Create channels
- Add teammates to your workspaces
- Real time messaging using SocketIO
- Authentication and Authoriation via session cookie
- Caching using
- Data saved to a PostgreSQL database via Express API.
- Deployed to Heroku(server) and Netlify(client)

## Demo

![](demo.gif)

**Prerequisites**

- [Node](https://nodejs.org)
- [PostgreSQL](https://www.postgresql.org/)
- [Redis](https://redis.io/)
- [Git](https://git-scm.com/)
- [Cypress](https://www.cypress.io)

## Install Locally

> create databases with `createdb stack_development` and `createdb stack_test`

1. clone client repo with

   `git clone git@github.com:ben-garcia/stack-client.git client`

2. install client dependencies with

   `cd client` and `npm install`

3. clone server repo with
   `git clone git@github.com:ben-garcia/stack-server.git server`

4. install dependencies with
   `cd server` and `npm install`

5. run the tests (start a separate Redis instance `redis-server --port 6380`)

   - jest

     `npm test`

   - cypress (server MUST start via `npm run start:test`)

     - via gui

       `npm run cy:open`

     - via terminal

       `npm rn cy:run`

6) start the server `npm start:dev` which will start the server on port 8080.

7) start the client `npm start` which will start the client on port 3000.

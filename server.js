'use strict';

const http = require('http');
const { config, handleRequest } = require('./lib/handler');

if (require.main === module) {
  http.createServer(handleRequest).listen(config.port, () => {
    console.log(`AeroBillet demarre sur http://localhost:${config.port}`);
    console.log(config.demoMode
      ? 'Mode DEMONSTRATION (cles Amadeus absentes ou DEMO_MODE=true). Voir .env.example pour activer l API reelle.'
      : `Connecte a Amadeus : ${config.amadeus.host}`);
  });
}

module.exports = { config, handleRequest };

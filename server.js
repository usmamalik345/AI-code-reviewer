const express = require('express');
const { ApolloServer } = require('apollo-server-express');
const bodyParser = require('body-parser');
const { sql, poolPromise } = require('./db');
const typeDefs = require('./src/graphql/typeDefs');
const resolvers = require('./src/graphql/resolvers/index');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Test route
app.get('/', (req, res) => {
  res.json({
    message: 'GraphQL Server chal raha hai 🚀',
    graphql: `http://localhost:${PORT}/graphql`
  });
});

// 🔑 GraphQL BODY PARSER (IMPORTANT)
app.use('/graphql', bodyParser.json());

async function startApolloServer() {
  const server = new ApolloServer({
    typeDefs,
    resolvers,
    context: async () => {
      const pool = await poolPromise;
      return { pool, sql };
    },
    introspection: true,
    playground: true
  });

  await server.start();

  server.applyMiddleware({
    app,
    path: '/graphql',
    bodyParserConfig: false
  });

  return server;
}

startApolloServer().then(server => {
  app.listen(PORT, () => {
    console.log(`🚀 Server: http://localhost:${PORT}`);
    console.log(`🎮 GraphQL: http://localhost:${PORT}${server.graphqlPath}`);
  });
});

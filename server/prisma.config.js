require('dotenv').config({ quiet: true });

module.exports = {
  schema: 'prisma/schema.prisma',
  datasource: { url: process.env.DATABASE_URL },
};

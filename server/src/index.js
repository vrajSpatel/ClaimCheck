require('dotenv').config({ quiet: true });
const app = require('./app');

const port = process.env.PORT || 4100;
app.listen(port, (err) => {
  if (err) throw err;
  console.log(`ClaimCheck is running at http://localhost:${port}`);
});

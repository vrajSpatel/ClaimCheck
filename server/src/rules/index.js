const fs = require('fs');
const path = require('path');

// Every other file in this folder is a rule type, so adding a rule is just adding a file
const ruleTypes = {};
for (const file of fs.readdirSync(__dirname)) {
  if (file === 'index.js') continue;
  const rule = require(path.join(__dirname, file));
  ruleTypes[rule.type] = rule;
}

// context: { expenses, otherExpenses, today }
function evaluate(rules, context) {
  return context.expenses.flatMap((expense) =>
    rules
      .filter((rule) => rule.enabled)
      .map((rule) => {
        const message = ruleTypes[rule.type].check(expense, rule.params, context);
        return {
          expenseId: expense.id,
          ruleId: rule.id,
          rule: rule.name,
          result: message ? rule.severity.toLowerCase() : 'pass',
          message,
        };
      })
  );
}

module.exports = { ruleTypes, evaluate };

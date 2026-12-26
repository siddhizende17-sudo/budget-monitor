const Expenditure = require('../models/Expenditure');

const getBudgetSpendTotals = async (budgets) => {
  if (!budgets.length) return new Map();

  const totals = await Expenditure.aggregate([
    {
      $match: {
        budgetId: { $in: budgets.map((budget) => budget._id) },
        status: { $ne: 'Rejected' },
      },
    },
    { $group: { _id: '$budgetId', totalSpent: { $sum: '$amountSpent' } } },
  ]);

  return new Map(totals.map(({ _id, totalSpent }) => [_id.toString(), totalSpent]));
};

const applyCurrentSpendTotals = async (budgets) => {
  const spendTotals = await getBudgetSpendTotals(budgets);

  return budgets.map((budget) => {
    const totalSpent = spendTotals.get(budget._id.toString()) || 0;
    const utilizationPercentage = budget.allocatedAmount > 0
      ? Math.round((totalSpent / budget.allocatedAmount) * 10000) / 100
      : 0;

    if (typeof budget.set === 'function') {
      budget.set({ totalSpent, utilizationPercentage });
      return budget;
    }

    return { ...budget, totalSpent, utilizationPercentage };
  });
};

module.exports = { applyCurrentSpendTotals, getBudgetSpendTotals };

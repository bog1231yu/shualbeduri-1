#!/usr/bin/env node

const { program } = require('commander');
const fs = require('fs').promises;
const path = require('path');

const DB_PATH = path.join(__dirname, 'expenses.json');

async function readExpenses() {
    try {
        const data = await fs.readFile(DB_PATH, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
}

async function writeExpenses(expenses) {
    await fs.writeFile(DB_PATH, JSON.stringify(expenses, null, 2));
}

async function validateExpense(price) {
    if (price < 10) {
        throw new Error('Expense amount must be at least 10');
    }
}

program
    .command('create')
    .description('Create a new expense')
    .requiredOption('-c, --category <category>', 'expense category')
    .requiredOption('-p, --price <price>', 'expense price')
    .option('-d, --description <description>', 'expense description')
    .action(async (options) => {
        try {
            const price = parseFloat(options.price);
            await validateExpense(price);

            const expense = {
                id: Date.now().toString(),
                category: options.category,
                price: price,
                description: options.description || '',
                createdAt: new Date().toISOString()
            };

            const expenses = await readExpenses();
            expenses.push(expense);
            await writeExpenses(expenses);
            console.log('Expense created successfully');
        } catch (error) {
            console.error('Error:', error.message);
        }
    });

program
    .command('show')
    .description('Show all expenses')
    .option('--asc', 'sort by date ascending')
    .option('--desc', 'sort by date descending')
    .option('-c, --category <category>', 'filter by category')
    .option('-p, --page <page>', 'page number', '1')
    .option('-l, --limit <limit>', 'items per page', '10')
    .action(async (options) => {
        try {
            let expenses = await readExpenses();

            if (options.category) {
                expenses = expenses.filter(e => e.category.toLowerCase() === options.category.toLowerCase());
            }

            if (options.asc) {
                expenses.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            } else if (options.desc) {
                expenses.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            }

            const page = parseInt(options.page);
            const limit = parseInt(options.limit);
            const startIndex = (page - 1) * limit;
            const endIndex = page * limit;
            const paginatedExpenses = expenses.slice(startIndex, endIndex);

            console.log('Total expenses:', expenses.length);
            console.log('Page:', page, 'of', Math.ceil(expenses.length / limit));
            console.log('Expenses:', JSON.stringify(paginatedExpenses, null, 2));
        } catch (error) {
            console.error('Error:', error.message);
        }
    });

program
    .command('get <id>')
    .description('Get expense by ID')
    .action(async (id) => {
        try {
            const expenses = await readExpenses();
            const expense = expenses.find(e => e.id === id);
            if (expense) {
                console.log('Expense:', expense);
            } else {
                console.log('Expense not found');
            }
        } catch (error) {
            console.error('Error:', error.message);
        }
    });

program
    .command('update <id>')
    .description('Update an expense')
    .option('-c, --category <category>', 'expense category')
    .option('-p, --price <price>', 'expense price')
    .option('-d, --description <description>', 'expense description')
    .action(async (id, options) => {
        try {
            const expenses = await readExpenses();
            const index = expenses.findIndex(e => e.id === id);
            
            if (index === -1) {
                console.log('Expense not found');
                return;
            }

            if (options.price) {
                const price = parseFloat(options.price);
                await validateExpense(price);
                expenses[index].price = price;
            }

            if (options.category) {
                expenses[index].category = options.category;
            }

            if (options.description) {
                expenses[index].description = options.description;
            }

            await writeExpenses(expenses);
            console.log('Expense updated successfully');
        } catch (error) {
            console.error('Error:', error.message);
        }
    });

program
    .command('delete <id>')
    .description('Delete an expense')
    .action(async (id) => {
        try {
            const expenses = await readExpenses();
            const filteredExpenses = expenses.filter(e => e.id !== id);
            
            if (filteredExpenses.length === expenses.length) {
                console.log('Expense not found');
                return;
            }

            await writeExpenses(filteredExpenses);
            console.log('Expense deleted successfully');
        } catch (error) {
            console.error('Error:', error.message);
        }
    });

program
    .command('search <date>')
    .description('Search expenses by date (YYYY-MM-DD)')
    .action(async (date) => {
        try {
            const expenses = await readExpenses();
            const searchDate = new Date(date).toISOString().split('T')[0];
            
            const matchingExpenses = expenses.filter(e => {
                const expenseDate = new Date(e.createdAt).toISOString().split('T')[0];
                return expenseDate === searchDate;
            });

            console.log('Matching expenses:', JSON.stringify(matchingExpenses, null, 2));
        } catch (error) {
            console.error('Error:', error.message);
        }
    });

program.parse(process.argv);
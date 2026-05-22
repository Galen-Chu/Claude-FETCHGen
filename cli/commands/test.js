/**
 * 測試命令實作
 */

const axios = require('axios');
const chalk = require('chalk');
const ora = require('ora');

const API_URL = process.env.FETCHGEN_API_URL || 'http://localhost:3001';

async function listSuites() {
  try {
    const response = await axios.get(`${API_URL}/api/test/suites`);
    const suites = response.data.data;

    if (suites.length === 0) {
      console.log(chalk.yellow('尚無測試套件'));
      return;
    }

    console.log(chalk.cyan(`\n共有 ${suites.length} 個測試套件:\n`));

    suites.forEach(suite => {
      console.log(`  ${chalk.cyan(suite.id)}`);
      console.log(`  ${chalk.bold(suite.name)}`);
      console.log(chalk.gray(`  ${suite.tests.length} 個測試\n`));
    });
  } catch (error) {
    console.error(chalk.red('獲取測試套件失敗'));
    console.error(chalk.red(error.message));
    process.exit(1);
  }
}

async function runSuite(suiteId) {
  const spinner = ora('執行測試套件...').start();

  try {
    const response = await axios.post(`${API_URL}/api/test/suites/${suiteId}/run`);
    spinner.succeed('測試完成');

    const report = response.data.data;

    console.log(chalk.cyan(`\n📊 測試報告: ${report.suiteName}\n`));
    console.log(`  總計:  ${report.summary.total}`);
    console.log(`  通過:  ${chalk.green(report.summary.passed)}`);
    console.log(`  失敗:  ${report.summary.failed > 0 ? chalk.red(report.summary.failed) : chalk.gray(report.summary.failed)}`);

    if (report.summary.failed > 0) {
      console.log(chalk.red('\n❌ 失敗的測試:\n'));
      report.results.filter(r => !r.success).forEach(r => {
        console.log(chalk.red(`  ✗ ${r.name}`));
        if (r.error) {
          console.log(chalk.gray(`    ${r.error}`));
        }
      });
    } else {
      console.log(chalk.green('\n✓ 所有測試通過！\n'));
    }
  } catch (error) {
    spinner.fail('執行失敗');
    console.error(chalk.red(error.response?.data?.error || error.message));
    process.exit(1);
  }
}

async function listReports() {
  try {
    const response = await axios.get(`${API_URL}/api/test/reports`);
    const reports = response.data.data;

    if (reports.length === 0) {
      console.log(chalk.yellow('尚無測試報告'));
      return;
    }

    console.log(chalk.cyan(`\n共有 ${reports.length} 份測試報告:\n`));

    reports.forEach(report => {
      const status = report.summary.failed === 0 ?
        chalk.green('✓') : chalk.red('✗');

      console.log(`  ${status} ${report.id}`);
      console.log(`     ${chalk.bold(report.suiteName)}`);
      console.log(`     ${chalk.green(report.summary.passed)}/${chalk.gray(report.summary.total)} 通過`);
      console.log(chalk.gray(`     ${new Date(report.executedAt).toLocaleString('zh-TW')}\n`));
    });
  } catch (error) {
    console.error(chalk.red('獲取測試報告失敗'));
    console.error(chalk.red(error.message));
    process.exit(1);
  }
}

module.exports = {
  testCommands: {
    listSuites,
    runSuite,
    listReports
  }
};

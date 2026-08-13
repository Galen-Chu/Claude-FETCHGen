/**
 * Mock 命令實作
 */

const axios = require('axios');
const chalk = require('chalk');
const ora = require('ora');

const API_URL = process.env.FETCHGEN_API_URL || 'http://localhost:3001';

async function add(url, options) {
  const spinner = ora('創建 Mock 規則...').start();

  try {
    const response = await axios.post(`${API_URL}/api/mock/rules`, {
      method: options.method.toUpperCase(),
      url,
      statusCode: parseInt(options.status, 10) || 200,
      response: options.response ? JSON.parse(options.response) : { status: 'ok' },
      description: options.description || `Mock for ${url}`
    });

    spinner.succeed('Mock 規則創建成功');
    console.log(chalk.green(`\n✓ 規則 ID: ${response.data.data.id}`));
    console.log(chalk.cyan(`  URL: ${response.data.data.url}`));
    console.log(chalk.cyan(`  方法: ${response.data.data.method}`));
  } catch (error) {
    spinner.fail('創建失敗');
    console.error(chalk.red(error.response?.data?.error || error.message));
    process.exit(1);
  }
}

async function list() {
  try {
    const response = await axios.get(`${API_URL}/api/mock/rules`);
    const rules = response.data.data;

    if (rules.length === 0) {
      console.log(chalk.yellow('尚無 Mock 規則'));
      return;
    }

    console.log(chalk.cyan(`\n共有 ${rules.length} 條 Mock 規則:\n`));

    rules.forEach(rule => {
      const status = rule.enabled ? chalk.green('● 啟用') : chalk.gray('○ 停用');
      const method = colorizeMethod(rule.method);
      console.log(`  ${status}  ${method}  ${rule.url}`);
      if (rule.description) {
        console.log(chalk.gray(`         ${rule.description}`));
      }
    });
    console.log('');
  } catch (error) {
    console.error(chalk.red('獲取規則列表失敗'));
    console.error(chalk.red(error.message));
    process.exit(1);
  }
}

async function get(id) {
  const spinner = ora('獲取 Mock 規則...').start();

  try {
    const response = await axios.get(`${API_URL}/api/mock/rules/${id}`);
    spinner.succeed('獲取成功');

    const rule = response.data.data;
    console.log(chalk.cyan(`\n📋 Mock 規則詳情\n`));
    console.log(`  ID:        ${rule.id}`);
    console.log(`  方法:      ${colorizeMethod(rule.method)}`);
    console.log(`  URL:       ${rule.url}`);
    console.log(`  狀態碼:    ${rule.statusCode}`);
    console.log(`  狀態:      ${rule.enabled ? chalk.green('啟用') : chalk.gray('停用')}`);
    console.log(`  描述:      ${rule.description || '無'}`);
    console.log(chalk.gray('\n  響應:'));
    console.log(chalk.gray(`  ${JSON.stringify(rule.response, null, 2).replace(/\n/g, '\n  ')}`));
    console.log('');
  } catch (error) {
    spinner.fail('獲取失敗');
    console.error(chalk.red(error.response?.data?.error || error.message));
    process.exit(1);
  }
}

async function remove(id) {
  const spinner = ora('刪除 Mock 規則...').start();

  try {
    await axios.delete(`${API_URL}/api/mock/rules/${id}`);
    spinner.succeed('刪除成功');
  } catch (error) {
    spinner.fail('刪除失敗');
    console.error(chalk.red(error.response?.data?.error || error.message));
    process.exit(1);
  }
}

async function toggle(id) {
  const spinner = ora('切換 Mock 規則狀態...').start();

  try {
    const response = await axios.patch(`${API_URL}/api/mock/rules/${id}/toggle`);
    spinner.succeed('切換成功');

    const rule = response.data.data;
    const status = rule.enabled ? '已啟用' : '已停用';
    console.log(chalk.green(`\n✓ 規則 ${status}`));
  } catch (error) {
    spinner.fail('切換失敗');
    console.error(chalk.red(error.response?.data?.error || error.message));
    process.exit(1);
  }
}

async function clear() {
  const spinner = ora('清除所有 Mock 規則...').start();

  try {
    const response = await axios.delete(`${API_URL}/api/mock/rules`);
    spinner.succeed(`清除成功 (${response.data.message})`);
  } catch (error) {
    spinner.fail('清除失敗');
    console.error(chalk.red(error.response?.data?.error || error.message));
    process.exit(1);
  }
}

async function generateFromUrl(url, options) {
  const spinner = ora('從 URL 生成 Mock 規則...').start();

  try {
    const response = await axios.post(`${API_URL}/api/mock/generate/from-url`, {
      url,
      method: options.method.toUpperCase()
    });

    spinner.succeed('Mock 規則生成成功');

    const rule = response.data.data;
    const parsed = response.data.parsed;

    console.log(chalk.green(`\n✓ 規則 ID: ${rule.id}`));
    console.log(chalk.cyan(`  URL: ${rule.url}`));
    console.log(chalk.cyan(`  方法: ${rule.method}`));

    if (parsed.parsedXML) {
      console.log(chalk.green('\n  解析到 XML 參數:'));
      Object.entries(parsed.parsedXML).forEach(([key, value]) => {
        if (key !== 'rows') {
          console.log(chalk.gray(`    ${key}: ${value}`));
        }
      });
    }

    if (parsed.queryParams && Object.keys(parsed.queryParams).length > 0) {
      console.log(chalk.green('\n  解析到查詢參數:'));
      Object.entries(parsed.queryParams).forEach(([key, value]) => {
        console.log(chalk.gray(`    ${key}: ${value}`));
      });
    }

    console.log('');
  } catch (error) {
    spinner.fail('生成失敗');
    console.error(chalk.red(error.response?.data?.error || error.message));
    process.exit(1);
  }
}

async function generateFromFetch(code) {
  const spinner = ora('從 Fetch 指令生成 Mock 規則...').start();

  try {
    const response = await axios.post(`${API_URL}/api/mock/generate/from-fetch`, {
      code
    });

    spinner.succeed('Mock 規則生成成功');

    const rule = response.data.data;
    console.log(chalk.green(`\n✓ 規則 ID: ${rule.id}`));
    console.log(chalk.cyan(`  URL: ${rule.url}`));
    console.log(chalk.cyan(`  方法: ${rule.method}`));

    if (rule.metadata.originalHeaders?.Authorization) {
      console.log(chalk.green('\n  檢測到 Authorization header'));
    }

    console.log('');
  } catch (error) {
    spinner.fail('生成失敗');
    console.error(chalk.red(error.response?.data?.error || error.message));
    process.exit(1);
  }
}

function colorizeMethod(method) {
  const colors = {
    GET: chalk.blue,
    POST: chalk.green,
    PUT: chalk.yellow,
    DELETE: chalk.red,
    PATCH: chalk.magenta
  };
  return (colors[method] || chalk.gray)(method);
}

module.exports = {
  mockCommands: {
    add,
    list,
    get,
    remove,
    toggle,
    clear,
    generateFromUrl,
    generateFromFetch
  }
};

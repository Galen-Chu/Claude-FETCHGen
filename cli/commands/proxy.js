/**
 * Proxy 命令實作
 */

const axios = require('axios');
const chalk = require('chalk');
const ora = require('ora');

const API_URL = process.env.FETCHGEN_API_URL || 'http://localhost:3001';

async function proxyCommand(url, options) {
  const spinner = ora('發送代理請求...').start();

  try {
    // 構建 headers
    const headers = {};
    if (Array.isArray(options.header)) {
      options.header.forEach(h => {
        const [key, ...valueParts] = h.split(':');
        if (key && valueParts.length > 0) {
          headers[key.trim()] = valueParts.join(':').trim();
        }
      });
    }

    // 構建請求配置
    const config = {
      method: options.method.toUpperCase(),
      url: '/api/proxy/' + url.replace(/^https?:\/\/[^/]+/, ''),
      baseURL: API_URL,
      headers,
      params: { target: url }
    };

    // 如果有 data
    if (options.data) {
      config.data = options.data;
      config.headers['Content-Type'] = 'application/json';
    }

    const response = await axios(config);

    spinner.succeed('請求完成');

    // 輸出結果
    console.log(chalk.green(`\n✓ 狀態碼: ${response.status}`));

    if (options.verbose) {
      console.log(chalk.gray('\n--- 響應頭 ---'));
      console.log(JSON.stringify(response.headers, null, 2));
    }

    console.log(chalk.gray('\n--- 響應內容 ---'));

    if (options.output) {
      const fs = require('fs');
      fs.writeFileSync(options.output, JSON.stringify(response.data, null, 2));
      console.log(chalk.cyan(`\n已保存到: ${options.output}`));
    } else {
      console.log(JSON.stringify(response.data, null, 2));
    }

  } catch (error) {
    spinner.fail('請求失敗');
    if (error.response) {
      console.error(chalk.red(`狀態碼: ${error.response.status}`));
      console.error(chalk.gray(JSON.stringify(error.response.data, null, 2)));
    } else {
      console.error(chalk.red(error.message));
    }
    process.exit(1);
  }
}

module.exports = { proxyCommand };

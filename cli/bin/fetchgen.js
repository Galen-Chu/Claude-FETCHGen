#!/usr/bin/env node

/**
 * Claude-FETCHGen CLI
 * API 串接測試工具命令列介面
 */

const { program } = require('commander');
const chalk = require('chalk');
const { proxyCommand } = require('../commands/proxy');
const { mockCommands } = require('../commands/mock');
const { testCommands } = require('../commands/test');

program
  .name('fetchgen')
  .description('Claude-FETCHGen - API 串接測試工具')
  .version('1.0.0');

// Proxy 命令
program
  .command('proxy <url>')
  .description('發送代理請求到目標 URL')
  .option('-X, --method <method>', 'HTTP 方法', 'GET')
  .option('-H, --header <header>', '自定義 header (可重複)', [])
  .option('-d, --data <data>', '請求 body')
  .option('-o, --output <file>', '輸出到檔案')
  .option('-v, --verbose', '詳細輸出')
  .action(proxyCommand);

// Mock 命令組
const mockCmd = program
  .command('mock')
  .description('Mock 規則管理');

mockCmd
  .command('add <url>')
  .description('添加 mock 規則')
  .option('-X, --method <method>', 'HTTP 方法', 'GET')
  .option('-s, --status <code>', '響應狀態碼', '200')
  .option('-r, --response <json>', '響應 JSON')
  .option('-d, --description <desc>', '規則描述')
  .action((url, options) => mockCommands.add(url, options));

mockCmd
  .command('list')
  .description('列出所有 mock 規則')
  .action(mockCommands.list);

mockCmd
  .command('get <id>')
  .description('獲取 mock 規則詳情')
  .action(mockCommands.get);

mockCmd
  .command('remove <id>')
  .description('刪除 mock 規則')
  .action(mockCommands.remove);

mockCmd
  .command('toggle <id>')
  .description('啟用/停用 mock 規則')
  .action(mockCommands.toggle);

mockCmd
  .command('clear')
  .description('清除所有 mock 規則')
  .action(mockCommands.clear);

// 從 URL 生成 Mock
mockCmd
  .command('generate-from-url <url>')
  .description('從 HTTP URL 生成 mock 規則')
  .option('-X, --method <method>', 'HTTP 方法', 'GET')
  .action((url, options) => mockCommands.generateFromUrl(url, options));

// 從 Fetch 生成 Mock
mockCmd
  .command('generate-from-fetch <code>')
  .description('從 fetch 指令生成 mock 規則')
  .action((code) => mockCommands.generateFromFetch(code));

// 測試命令組
const testCmd = program
  .command('test')
  .description('測試執行');

testCmd
  .command('suites')
  .description('列出所有測試套件')
  .action(testCommands.listSuites);

testCmd
  .command('run <suiteId>')
  .description('執行測試套件')
  .action(testCommands.runSuite);

testCmd
  .command('reports')
  .description('列出測試報告')
  .action(testCommands.listReports);

// 服務器命令
program
  .command('server')
  .description('啟動 API 服務器')
  .option('-p, --port <port>', '端口', '3001')
  .action((options) => {
    console.log(chalk.blue('🚀 啟動 Claude-FETCHGen 服務器...'));
    console.log(chalk.gray(`提示: 使用 'npm run dev' 從專案根目錄啟動完整服務`));
  });

// 配置命令
program
  .command('config')
  .description('顯示配置信息')
  .action(() => {
    const API_URL = process.env.FETCHGEN_API_URL || 'http://localhost:3001';
    console.log(chalk.cyan('\n📋 Claude-FETCHGen 配置\n'));
    console.log(`  API URL: ${chalk.yellow(API_URL)}`);
    console.log(`  Node 版本: ${chalk.yellow(process.version)}`);
    console.log(chalk.gray('\n提示: 設置 FETCHGEN_API_URL 環境變數自定義 API 地址\n'));
  });

// 解析命令
program.parse();

#!/usr/bin/env node
/**
 * Comet Cookie Extractor CLI
 * Uses @steipete/sweet-cookie library to extract cookies from Comet browser.
 * 
 * Usage:
 *   node comet-cookies.mjs --domain example.com
 *   node comet-cookies.mjs --domain example.com --name session
 *   node comet-cookies.mjs --domain example.com --format header
 */

import { getCookies, toCookieHeader } from '@steipete/sweet-cookie';
import { readFileSync, writeFileSync } from 'fs';

function showHelp() {
  console.log(`
Comet Cookie Extractor - Extract cookies from Comet browser

Usage:
  node comet-cookies.mjs [options]

Options:
  --db <path>        Path to Cookies database (default: ~/Library/Application Support/Comet/Default/Cookies)
  --domain <domain>  Filter by domain (matches exact domain or subdomains)
  --name <name>      Filter by cookie name
  --url <url>        Filter cookies by URL
  --format <format>  Output format: json, header, table (default: json)
  --output <file>    Output file (default: stdout)
  --origins <urls>   Additional origins to consider (comma-separated)
  --include-expired  Include expired cookies
  --debug            Enable debug output
  -h, --help         Show this help message

Examples:
  node comet-cookies.mjs --domain github.com
  node comet-cookies.mjs --domain github.com --name session
  node comet-cookies.mjs --domain github.com --format header
  node comet-cookies.mjs --url https://api.github.com/user
`);
}

function parseArgs(args) {
  const options = {
    db: `${process.env.HOME}/Library/Application Support/Comet/Default/Cookies`,
    domain: null,
    name: null,
    url: null,
    format: 'json',
    output: null,
    origins: [],
    includeExpired: false,
    debug: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '-h':
      case '--help':
        showHelp();
        process.exit(0);
        break;
      case '--db':
        options.db = args[++i];
        break;
      case '--domain':
        options.domain = args[++i];
        break;
      case '--name':
        options.name = args[++i];
        break;
      case '--url':
        options.url = args[++i];
        break;
      case '--format':
        options.format = args[++i];
        break;
      case '--output':
      case '-o':
        options.output = args[++i];
        break;
      case '--origins':
        options.origins = args[++i].split(',').map(s => s.trim());
        break;
      case '--include-expired':
        options.includeExpired = true;
        break;
      case '--debug':
        options.debug = true;
        break;
      default:
        if (arg.startsWith('-')) {
          console.error(`Unknown option: ${arg}`);
          process.exit(1);
        }
    }
  }

  return options;
}

function formatAsTable(cookies) {
  const lines = [];
  lines.push(`${'Domain'.padEnd(35)} ${'Name'.padEnd(25)} ${'Value'.padEnd(40)} ${'Flags'.padEnd(15)}`);
  lines.push('-'.repeat(115));
  
  for (const cookie of cookies) {
    let value = cookie.value || '';
    if (value.length > 37) {
      value = value.slice(0, 37) + '...';
    }
    const flags = [
      cookie.secure ? 'Secure' : '',
      cookie.httpOnly ? 'HttpOnly' : '',
      cookie.sameSite ? `SameSite=${cookie.sameSite}` : '',
    ].filter(Boolean).join(',');
    
    lines.push(`${cookie.domain.padEnd(35)} ${cookie.name.padEnd(25)} ${value.padEnd(40)} ${flags.padEnd(15)}`);
  }
  
  return lines.join('\n');
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    showHelp();
    process.exit(0);
  }
  
  const options = parseArgs(args);
  
  // Validate required options
  if (!options.domain && !options.url) {
    console.error('Error: Either --domain or --url is required');
    process.exit(1);
  }
  
  // Build the URL from domain if not provided
  const url = options.url || `https://${options.domain}/`;
  
  // Build filter options for getCookies
  const getCookiesOptions = {
    url: url,
    browsers: ['chrome'],
    chromeProfile: options.db,
    includeExpired: options.includeExpired,
    debug: options.debug,
  };
  
  // Add origins if provided
  if (options.origins.length > 0) {
    getCookiesOptions.origins = options.origins;
  }
  
  // Add name filter if provided
  if (options.name) {
    getCookiesOptions.names = [options.name];
  }
  
  try {
    const { cookies, warnings } = await getCookies(getCookiesOptions);
    
    // Print warnings to stderr
    for (const warning of warnings) {
      console.warn(`Warning: ${warning}`);
    }
    
    if (cookies.length === 0) {
      console.error('No cookies found matching the criteria.');
      process.exit(0);
    }
    
    // Format output
    let output;
    switch (options.format) {
      case 'json':
        output = JSON.stringify(cookies, null, 2);
        break;
      case 'header':
        output = toCookieHeader(cookies, { dedupeByName: true });
        break;
      case 'table':
        output = formatAsTable(cookies);
        break;
      default:
        output = JSON.stringify(cookies, null, 2);
    }
    
    // Write output
    if (options.output) {
      writeFileSync(options.output, output);
      console.error(`Wrote ${cookies.length} cookie(s) to ${options.output}`);
    } else {
      console.log(output);
    }
    
  } catch (error) {
    console.error(`Error: ${error.message}`);
    if (options.debug) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

main();

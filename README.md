# Comet Cookie Extractor

A CLI tool to extract cookies from Comet browser (Chromium-based) using the [`@steipete/sweet-cookie`](https://github.com/steipete/sweet-cookie) library.

## Features

- Extract cookies from Comet browser's SQLite cookie database
- Decrypt encrypted cookies using the macOS Keychain
- Filter by domain, cookie name, or URL
- Output in JSON, HTTP header, or table format
- Patched version of sweet-cookie that supports Comet Safe Storage

## Installation

```bash
npm install
```

This will automatically apply the patches to sweet-cookie to support Comet Safe Storage.

## Usage

```bash
node comet-cookies.mjs [options]
```

### Options

| Option | Description |
|--------|-------------|
| `--db <path>` | Path to Cookies database (default: `~/Library/Application Support/Comet/Default/Cookies`) |
| `--domain <domain>` | Filter by domain (matches exact domain or subdomains) |
| `--name <name>` | Filter by cookie name |
| `--url <url>` | Filter cookies by URL |
| `--format <format>` | Output format: `json`, `header`, `table` (default: `json`) |
| `--output <file>` | Output file (default: stdout) |
| `--origins <urls>` | Additional origins to consider (comma-separated) |
| `--include-expired` | Include expired cookies |
| `--debug` | Enable debug output |
| `-h, --help` | Show help |

### Examples

```bash
# List all GitHub cookies
node comet-cookies.mjs --domain github.com

# Get a specific cookie
node comet-cookies.mjs --domain github.com --name user_session

# Output as HTTP header format
node comet-cookies.mjs --domain github.com --format header

# Save to file
node comet-cookies.mjs --domain api.github.com -o cookies.json

# Use with curl
node comet-cookies.mjs --url https://api.github.com/user --format curl
```

## How It Works

1. **Database Access**: Reads from Comet's SQLite cookie database at `~/Library/Application Support/Comet/Default/Cookies`
2. **Key Retrieval**: Gets the encryption key from macOS Keychain (service: "Comet Safe Storage")
3. **Decryption**: Uses AES-128-CBC with PBKDF2 key derivation to decrypt cookie values
4. **Filtering**: Filters cookies by domain, name, or URL as specified

## Patches

The tool includes patches to `@steipete/sweet-cookie` to support Comet's Safe Storage keychain entry:

- `patches/@steipete+sweet-cookie+0.1.0.patch`: Adds support for "Comet Safe Storage" keychain lookup

## Requirements

- macOS (uses Keychain for decryption key)
- Node.js >= 22 (for `node:sqlite`)
- Comet browser

## License

MIT

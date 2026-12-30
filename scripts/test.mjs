// Runs Vitest from the folder's real path. On Windows, a terminal opened at "d:\..." instead of
// "D:\..." makes Vitest load itself twice and find no tests. Can go once Vitest handles it.
import { realpathSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

process.chdir(realpathSync.native('.'))
const vitest = realpathSync.native('node_modules/vitest/vitest.mjs')
process.argv = [process.argv[0], vitest, 'run', ...process.argv.slice(2)]
await import(pathToFileURL(vitest).href)

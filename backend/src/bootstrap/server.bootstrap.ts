// src/bootstrap/server.bootstrap.ts
import "module-alias/register"
import "tsconfig-paths/register"
import "dotenv/config"
import os from "os"
import { config } from "@/config"
import { logger } from "@/infrastructure/logger"
import { getMainConnection, initializeConnectionManager, shutdownConnectionManager } from '@/infrastructure/database'

import { app } from './app.bootstrap'


// Helper: get local network IP
const getNetworkAddress = (): string => {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "localhost"
}

// Helper: format uptime nicely
const formatUptime = (ms: number): string => {
  if (ms < 1000) return `${ms.toFixed(0)}ms`
  return `${(ms / 1000).toFixed(2)}s`
}

// Main bootstrap function
export const startApp = async () => {
  const startTime = Date.now()

  try {
    // 1️⃣ Initialize database
    process.stdout.write("\n  🔄 Initializing database connections...\n")
    initializeConnectionManager()

    const { host, port, name } = await getMainConnection()
    const dbTime = Date.now() - startTime
    console.log(`  ✓ Main database connected in ${formatUptime(dbTime)}`)
    console.log(`    \x1b[2mmongodb://${host}:${port}/${name}\x1b[0m\n`)

    // 2️⃣ Start server
    const server = app.listen(config.port, () => {
      const totalTime = Date.now() - startTime
      const localUrl = `http://localhost:${config.port}`
      const networkUrl = `http://${getNetworkAddress()}:${config.port}`

      console.log(`  \x1b[32m\x1b[1m${config.app.name}\x1b[0m \x1b[2mv${config.app.version}\x1b[0m ready in \x1b[1m${formatUptime( totalTime)}\x1b[0m\n`)
      console.log(`  \x1b[1m➜\x1b[0m  \x1b[1mLocal:\x1b[0m   \x1b[36m${localUrl}\x1b[0m`)
      console.log(`  \x1b[1m➜\x1b[0m  \x1b[1mNetwork:\x1b[0m \x1b[36m${networkUrl}\x1b[0m`)
      console.log(`  \x1b[1m➜\x1b[0m  \x1b[1mDatabase:\x1b[0m \x1b[33m${host}:${port}/${name}\x1b[0m\n`)
      console.log(`  \x1b[2mpress \x1b[1mctrl+c\x1b[0m\x1b[2m to stop\x1b[0m\n`)
    })

    // 3️⃣ Graceful shutdown
    const gracefulShutdown = async (signal: string) => {
      console.log(`\n  \x1b[33m⚠ Shutting down gracefully... [${signal}]\x1b[0m\n`)

      server.close(async () => {
        process.stdout.write("  🔄 Closing database connections...\n")
        await shutdownConnectionManager()
        console.log("  ✓ All connections closed\n")
        console.log("  \x1b[32m✓ Server stopped successfully\x1b[0m\n")
        process.exit(0)
      })

      // Force shutdown after 10 seconds
      setTimeout(() => {
        console.log("\n  \x1b[31m✗ Forced shutdown after timeout\x1b[0m\n")
        process.exit(1)
      }, 10000)
    }

    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"))
    process.on("SIGINT", () => gracefulShutdown("SIGINT"))

  } catch (error) {
    console.log("\n  \x1b[31m✗ Failed to start server\x1b[0m\n")
    logger.error(error)
    await shutdownConnectionManager()
    process.exit(1)
  }
}

// If you want to start immediately
if (require.main === module) startApp()


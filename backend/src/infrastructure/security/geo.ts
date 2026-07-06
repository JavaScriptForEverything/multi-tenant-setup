import type { Request } from 'express'
import geoip from "geoip-lite";

export const detectRegionById = (req: Request) => {
  const ip = req.headers["x-forwarded-for"]?.toString().split(",")[0] || req.ip;
	if(!ip) return "other"

  const geo = geoip.lookup(ip);

  if (!geo) return "other";

  const country = geo.country;

  if (country === "BD") return "bdt"
  return "usd"
}

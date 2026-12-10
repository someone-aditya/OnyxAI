import fs from 'node:fs';
import os from 'node:os';
import { ONYX_BRAND } from '../../shared/constants/brand.ts';
import type { SystemTelemetry } from '../../shared/types/onyx.ts';

let previousCpuSnapshot = captureCpuTimes();

function captureCpuTimes(): { idle: number; total: number } {
  const cpus = os.cpus();
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    idle += cpu.times.idle;
    total += cpu.times.user + cpu.times.nice + cpu.times.sys + cpu.times.idle + cpu.times.irq;
  }
  return { idle, total };
}

export function getActualSystemTelemetry(): SystemTelemetry {
  const cpus = os.cpus();
  const currentSnapshot = captureCpuTimes();
  const idleDelta = currentSnapshot.idle - previousCpuSnapshot.idle;
  const totalDelta = currentSnapshot.total - previousCpuSnapshot.total;
  previousCpuSnapshot = currentSnapshot;

  let cpuUsagePercent = 0;
  if (totalDelta > 0) {
    cpuUsagePercent = Math.max(0, Math.min(100, Math.round(((totalDelta - idleDelta) / totalDelta) * 100)));
  } else if (currentSnapshot.total > 0) {
    cpuUsagePercent = Math.round(
      ((currentSnapshot.total - currentSnapshot.idle) / currentSnapshot.total) * 100,
    );
  }

  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;

  let storageTotalGb: number | null = null;
  let storageFreeGb: number | null = null;
  try {
    const fsStats = fs.statfsSync(process.cwd());
    storageTotalGb = Number(((fsStats.blocks * fsStats.bsize) / 1024 ** 3).toFixed(1));
    storageFreeGb = Number(((fsStats.bavail * fsStats.bsize) / 1024 ** 3).toFixed(1));
  } catch {
    storageTotalGb = null;
    storageFreeGb = null;
  }

  const networkInterfaces = os.networkInterfaces();
  const networkOnline = Object.values(networkInterfaces)
    .flat()
    .some((iface) => Boolean(iface && !iface.internal));

  return {
    runtimeEnvironment: 'node-backend',
    platform: `${os.type()} ${os.release()}`,
    arch: os.arch(),
    hostname: os.hostname(),
    cpuModel: cpus[0]?.model?.trim() || 'Host Processor',
    cpuCores: cpus.length,
    cpuUsagePercent,
    ramTotalGb: Number((totalMem / 1024 ** 3).toFixed(2)),
    ramUsedGb: Number((usedMem / 1024 ** 3).toFixed(2)),
    ramUsagePercent: Math.round((usedMem / totalMem) * 100),
    storageTotalGb,
    storageFreeGb,
    uptimeSeconds: Math.floor(os.uptime()),
    networkOnline,
    desktopVersion: ONYX_BRAND.versions.desktop,
    websiteVersion: ONYX_BRAND.versions.website,
    backendVersion: ONYX_BRAND.versions.backend,
    cloudConfigVersion: ONYX_BRAND.versions.cloudConfig,
    timestamp: new Date().toISOString(),
  };
}
